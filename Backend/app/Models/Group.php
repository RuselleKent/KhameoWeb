<?php

namespace App\Models;

use App\Services\InviteCodeService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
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

    protected $fillable = [
        'name',
        'description',
        'privacy',
        'kind',
        'organization',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'invite_link_active' => 'boolean',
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

    public function activityMaterials(): HasMany
    {
        return $this->hasMany(ActivityMaterial::class);
    }

    public function activityTemplates(): HasMany
    {
        return $this->hasMany(ActivityTemplate::class)->latest();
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
