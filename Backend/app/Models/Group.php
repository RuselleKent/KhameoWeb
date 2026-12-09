<?php

namespace App\Models;

use App\Services\InviteCodeService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * A school class or a community that practises together (docs/api-groups.md).
 */
class Group extends Model
{
    public const PRIVACY_PRIVATE = 'private';

    public const PRIVACY_PUBLIC = 'public';

    public const KIND_SCHOOL = 'school';

    public const KIND_COMMUNITY = 'community';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_DEACTIVATED = 'deactivated';

    /** Categories a group can pick (Create group and Group profile). */
    public const CATEGORIES = [
        'Presentation skills',
        'Public speaking',
        'Debate',
        'Storytelling',
        'Interview practice',
        'Business and pitching',
        'Academic',
        'Thesis defense',
    ];

    /** Days between asking to delete a group and it being deleted. */
    public const DELETION_WAIT_DAYS = 14;

    /**
     * Access rules a private group starts with. The co_host_* ones are what Co-Hosts may do
     * (docs/api-group-settings.md section 3).
     */
    public const PRIVATE_SETTINGS = [
        'unit_links_need_approval' => true,
        'invite_by_account' => true,
        'members_see_list' => true,
        'co_host_approve_requests' => true,
        'co_host_post_announcements' => true,
        'co_host_create_activities' => true,
        'co_host_view_submissions' => true,
    ];

    /** Slot and publishing rules a public group starts with (docs/api-group-settings.md section 3). */
    public const PUBLIC_SETTINGS = [
        'listed_in_discover' => true,
        'invite_link_admits' => true,
        'default_slots' => true,
        'co_host_manages_slots' => true,
        'coach_questions_need_publishing' => true,
    ];

    /** The welcome screen before the Primary Host changes it. */
    public const DEFAULT_WELCOME = [
        'enabled' => false,
        'title' => '',
        'message' => '',
        'rules' => [],
        'mustAgree' => false,
        'reagreeOnChange' => false,
    ];

    protected $fillable = [
        'name',
        'tagline',
        'description',
        'category',
        'privacy',
        'kind',
        'organization',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'invite_link_active' => 'boolean',
            'settings' => 'array',
            'welcome' => 'array',
            'profile_updated_at' => 'immutable_datetime',
            'welcome_updated_at' => 'immutable_datetime',
            'access_updated_at' => 'immutable_datetime',
            'deletion_requested_at' => 'immutable_datetime',
        ];
    }

    protected static function booted(): void
    {
        // Every group gets its own invite code when it's made.
        static::creating(function (Group $group) {
            $group->invite_code ??= app(InviteCodeService::class)->generate();
        });
    }

    /** Everyone in the group, with their role, including suspended people. */
    public function members(): HasMany
    {
        return $this->hasMany(GroupMember::class);
    }

    /** The one person who owns the group. */
    public function primaryHostMembership(): HasOne
    {
        return $this->hasOne(GroupMember::class)->where('role', GroupMember::ROLE_PRIMARY_HOST);
    }

    /** The group's Units, oldest first. */
    public function units(): HasMany
    {
        return $this->hasMany(Unit::class)->orderBy('id');
    }

    /** The group's activities, newest due date first. */
    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class)->latest('due_at');
    }

    /** Every submission to the group's activities (for /groups/{group}/submissions/{submission} links). */
    public function submissions(): HasManyThrough
    {
        return $this->hasManyThrough(ActivitySubmission::class, Activity::class);
    }

    public function activityMaterials(): HasMany
    {
        return $this->hasMany(ActivityMaterial::class);
    }

    public function activityTemplates(): HasMany
    {
        return $this->hasMany(ActivityTemplate::class)->latest();
    }

    public function announcements(): HasMany
    {
        return $this->hasMany(Announcement::class)->latest()->latest('id');
    }

    /** Ownership transfers the Primary Host asked for, newest first. */
    public function transfers(): HasMany
    {
        return $this->hasMany(GroupTransfer::class)->latest()->latest('id');
    }

    /** The account that last saved the group profile. */
    public function profileEditor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profile_updated_by');
    }

    /** Everyone who asked to join, any status. */
    public function joinRequests(): HasMany
    {
        return $this->hasMany(GroupJoinRequest::class);
    }

    /** The group's history, newest first. */
    public function events(): HasMany
    {
        return $this->hasMany(GroupEvent::class)->latest('created_at')->latest('id');
    }

    public function isPublic(): bool
    {
        return $this->privacy === self::PRIVACY_PUBLIC;
    }

    /** The group's rules, with the defaults for anything never saved. */
    public function setting(string $key): bool
    {
        $defaults = $this->isPublic() ? self::PUBLIC_SETTINGS : self::PRIVATE_SETTINGS;

        return (bool) ($this->settings[$key] ?? $defaults[$key] ?? false);
    }

    /** Every rule for this kind of group, saved values over the defaults. */
    public function allSettings(): array
    {
        $defaults = $this->isPublic() ? self::PUBLIC_SETTINGS : self::PRIVATE_SETTINGS;

        return array_map('boolval', array_merge($defaults, array_intersect_key($this->settings ?? [], $defaults)));
    }

    /** The welcome screen, with the defaults for anything never saved. */
    public function welcomeScreen(): array
    {
        return array_merge(self::DEFAULT_WELCOME, $this->welcome ?? []);
    }

    /** When the group will be deleted, if the Primary Host asked. */
    public function deletesAt(): ?CarbonImmutable
    {
        return $this->deletion_requested_at?->addDays(self::DELETION_WAIT_DAYS);
    }

    /** The app's address for the cover or logo, or null. `?v=` changes when the file does, so browsers refetch. */
    public function imageUrl(string $kind): ?string
    {
        $path = $kind === 'logo' ? $this->logo_path : $this->cover_path;

        return $path ? "/api/groups/{$this->id}/images/{$kind}?v=".substr(md5($path), 0, 8) : null;
    }

    /** Most slots one activity can have: half the group's active members (at least 1). */
    public function maxSlots(): int
    {
        return max(1, intdiv($this->members()->active()->count(), 2));
    }

    /** Adds member_count: how many active people are in the group. */
    public function scopeWithActiveMemberCount(Builder $query): void
    {
        $query->withCount(['members' => fn ($members) => $members->active()]);
    }

    /** This user's active membership here, or null if they aren't in the group. */
    public function membershipOf(User $user): ?GroupMember
    {
        return $this->members()->active()->where('user_id', $user->id)->first();
    }

    /** True when this user is the group's active Primary Host. */
    public function isPrimaryHost(User $user): bool
    {
        return $this->membershipOf($user)?->role === GroupMember::ROLE_PRIMARY_HOST;
    }

    /** The link staff open to ask to join (the group's own code). */
    public function inviteLink(): string
    {
        return self::joinLinkFor($this->invite_code);
    }

    /** The app link that opens "Join a group" with this code filled in. */
    public static function joinLinkFor(string $code): string
    {
        return rtrim(config('app.frontend_url'), '/').'/groups/join?code='.$code;
    }

    /** The app path of one of this group's pages, e.g. path('units/3') → "/groups/2/units/3". */
    public function path(string $page = ''): string
    {
        return rtrim("/groups/{$this->id}/{$page}", '/');
    }

    /**
     * Adds a line to the group's history. $actor null means Khameo did it ("System").
     *
     *   $group->record($host, GroupEvent::TYPE_MEMBERS, 'Approved', $user->name, $group->path('members'));
     */
    public function record(?User $actor, string $type, string $action, ?string $targetLabel = null, ?string $targetPath = null, ?string $detail = null): GroupEvent
    {
        return $this->events()->create([
            'actor_id' => $actor?->id,
            'type' => $type,
            'action' => $action,
            'target_label' => $targetLabel,
            'target_path' => $targetPath,
            'detail' => $detail,
        ]);
    }
}
