<?php

namespace App\Support;

use App\Models\Group;
use App\Models\GroupMember;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Who is looking at a group, and what they may see and do there (docs/api-groups.md section 7).
 *
 *   $viewer = GroupViewer::for($group, $request->user());   // 404 when they aren't in the group
 *   $viewer->view;        // 'host', 'cohost', 'coach', 'unitMember', 'publicHost', 'publicCohost', 'publicCoach', 'member'
 *   $viewer->unitIds();   // the Units they see (null = all of them, for the Primary Host)
 *   $viewer->can('post_announcements');
 *
 * The view names match the app's role views (Frontend groups.api.js), so the app and the API agree.
 */
class GroupViewer
{
    public const VIEWS = [
        Group::PRIVACY_PRIVATE => [
            GroupMember::ROLE_PRIMARY_HOST => 'host',
            GroupMember::ROLE_CO_HOST => 'cohost',
            GroupMember::ROLE_COACH => 'coach',
            GroupMember::ROLE_MEMBER => 'unitMember',
        ],
        Group::PRIVACY_PUBLIC => [
            GroupMember::ROLE_PRIMARY_HOST => 'publicHost',
            GroupMember::ROLE_CO_HOST => 'publicCohost',
            GroupMember::ROLE_COACH => 'publicCoach',
            GroupMember::ROLE_MEMBER => 'member',
        ],
    ];

    public readonly string $view;

    public readonly string $role;

    /** @var array<int>|null */
    private ?array $units = null;

    private bool $unitsLoaded = false;

    private function __construct(
        public readonly Group $group,
        public readonly User $user,
        public readonly GroupMember $membership,
    ) {
        $this->role = $membership->role;
        $this->view = self::VIEWS[$group->privacy][$membership->role];
    }

    /** The viewer, or a 404 when the user isn't an active member (so hidden groups stay hidden). */
    public static function for(Group $group, User $user): self
    {
        $membership = $group->membershipOf($user);

        if (! $membership) {
            throw new HttpResponseException(response()->json(['message' => 'Not found.'], 404));
        }

        return new self($group, $user, $membership);
    }

    public function isPrimaryHost(): bool
    {
        return $this->role === GroupMember::ROLE_PRIMARY_HOST;
    }

    public function isCoHost(): bool
    {
        return $this->role === GroupMember::ROLE_CO_HOST;
    }

    public function isCoach(): bool
    {
        return $this->role === GroupMember::ROLE_COACH;
    }

    public function isMember(): bool
    {
        return $this->role === GroupMember::ROLE_MEMBER;
    }

    /** Primary Host or Co-Host. */
    public function isHosting(): bool
    {
        return $this->isPrimaryHost() || $this->isCoHost();
    }

    /** Anyone who runs or coaches: Primary Host, Co-Host or Coach. */
    public function isStaff(): bool
    {
        return ! $this->isMember();
    }

    /**
     * The Units this person sees in a private group: every Unit for the Primary Host (null),
     * the assigned ones for a Co-Host or Coach, and their own for a Member.
     *
     * @return array<int>|null
     */
    public function unitIds(): ?array
    {
        if ($this->isPrimaryHost()) {
            return null;
        }

        if (! $this->unitsLoaded) {
            $this->units = DB::table('unit_members')
                ->join('units', 'units.id', '=', 'unit_members.unit_id')
                ->where('unit_members.group_member_id', $this->membership->id)
                ->where('units.group_id', $this->group->id)
                ->orderBy('units.id')
                ->pluck('units.id')
                ->map(fn ($id) => (int) $id)
                ->all();
            $this->unitsLoaded = true;
        }

        return $this->units;
    }

    /** True when this person sees the Unit (always for the Primary Host). */
    public function seesUnit(int $unitId): bool
    {
        $ids = $this->unitIds();

        return $ids === null || in_array($unitId, $ids, true);
    }

    /**
     * What this person may do. The Primary Host may do everything; a Co-Host what the Primary Host allows
     * (private: co_host_* settings; public: co_host_manages_slots); a Coach only reviews.
     */
    public function can(string $ability): bool
    {
        if ($this->isPrimaryHost()) {
            return true;
        }

        return match ($ability) {
            // Private groups
            'approve_requests' => $this->isCoHost() && $this->group->setting('co_host_approve_requests'),
            'post_announcements' => $this->isCoHost() && $this->group->setting('co_host_post_announcements'),
            'create_activities' => ($this->isCoHost() && $this->group->setting('co_host_create_activities')) || $this->isCoach(),
            'approve_activities' => $this->isCoHost(),
            'grade' => $this->isCoach() || ($this->isCoHost() && $this->group->setting('co_host_view_submissions')),
            // Public groups
            'manage_slots' => $this->isCoHost() && $this->group->setting('co_host_manages_slots'),
            'publish_activities' => $this->isCoHost(),
            'give_feedback' => $this->isCoach(),
            default => false,
        };
    }

    /** Stops the request with 403 unless they may do it. */
    public function authorize(string $ability, string $message = 'You can’t do this in this group.'): void
    {
        if (! $this->can($ability)) {
            throw new HttpResponseException(response()->json(['message' => $message], 403));
        }
    }

    /** Stops the request with 403 unless they're one of these views. */
    public function require(array $views, string $message = 'You can’t open this in this group.'): void
    {
        if (! in_array($this->view, $views, true)) {
            throw new HttpResponseException(response()->json(['message' => $message], 403));
        }
    }

    /** Stops the request with 403 unless they're staff of this Unit. */
    public function requireUnit(int $unitId): void
    {
        if (! $this->seesUnit($unitId)) {
            throw new HttpResponseException(response()->json(['message' => 'This Unit isn’t one of yours.'], 403));
        }
    }
}
