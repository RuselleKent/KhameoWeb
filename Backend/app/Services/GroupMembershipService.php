<?php

namespace App\Services;

use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupJoinRequest;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Joining a group with a code, and the Primary Host approving or declining it (docs/api-groups.md
 * sections 3 and 5). Every change is written to the group's history.
 */
class GroupMembershipService
{
    /**
     * What a code points to: [group, unit or null], or null when no open group or Unit has it.
     * The group's own code (staff link) only works while the link is on; a Unit's code only while
     * that Unit is open.
     *
     * @return array{0: Group, 1: ?Unit}|null
     */
    public function findByCode(string $code): ?array
    {
        $code = strtoupper(trim($code));

        $group = Group::where('invite_code', $code)
            ->where('status', Group::STATUS_ACTIVE)
            ->where('invite_link_active', true)
            ->first();

        if ($group) {
            return [$group, null];
        }

        $unit = Unit::where('code', $code)->where('status', Unit::STATUS_ACTIVE)->with('group')->first();

        if ($unit && $unit->group->status === Group::STATUS_ACTIVE) {
            return [$unit->group, $unit];
        }

        return null;
    }

    /**
     * Asks to join. Private groups always need the Primary Host's approval, so this makes (or reuses)
     * a pending request.
     */
    public function requestToJoin(User $user, Group $group, ?Unit $unit): GroupJoinRequest
    {
        return $group->joinRequests()->pending()->firstOrCreate(
            ['user_id' => $user->id],
            ['unit_id' => $unit?->id, 'status' => GroupJoinRequest::STATUS_PENDING],
        );
    }

    /**
     * Lets them in. A Unit request makes them a Member of that Unit. A staff request makes them the
     * role the host picked (Co-Host or Coach), assigned to the Units the host picked.
     *
     * @param  array<int>  $unitIds  only for staff requests
     */
    public function approve(GroupJoinRequest $request, User $host, ?string $role = null, array $unitIds = []): GroupMember
    {
        return DB::transaction(function () use ($request, $host, $role, $unitIds) {
            $group = $request->group;
            $role = $request->isForStaff() ? $role : GroupMember::ROLE_MEMBER;
            $unitIds = $request->isForStaff() ? $unitIds : [$request->unit_id];

            // Someone who left or was removed before gets their old row back.
            $membership = $group->members()->updateOrCreate(
                ['user_id' => $request->user_id],
                ['role' => $role, 'status' => GroupMember::STATUS_ACTIVE, 'joined_at' => now()],
            );
            $membership->units()->sync($unitIds);

            $request->decide(GroupJoinRequest::STATUS_APPROVED, $host);

            $unitNames = $group->units()->whereKey($unitIds)->pluck('name')->join(', ');
            $asRole = $request->isForStaff() ? ' as '.GroupMember::ROLE_LABELS[$role] : '';
            $group->record($host, GroupEvent::TYPE_MEMBERS, 'Approved', $request->user->name, $this->placeOf($group, $request), " into {$unitNames}{$asRole}");

            return $membership;
        });
    }

    public function decline(GroupJoinRequest $request, User $host): void
    {
        $request->decide(GroupJoinRequest::STATUS_DECLINED, $host);

        $request->group->record($host, GroupEvent::TYPE_MEMBERS, 'Declined', $request->user->name, $this->placeOf($request->group, $request));
    }

    /**
     * Takes a Member out of their Unit. Members only belong to one Unit, so they leave the group too;
     * they can ask again with the Unit's code.
     */
    public function removeFromUnit(GroupMember $membership, Unit $unit, User $host): void
    {
        DB::transaction(function () use ($membership, $unit, $host) {
            $name = $membership->user->name;

            if ($membership->role === GroupMember::ROLE_MEMBER) {
                $membership->delete();
            } else {
                $membership->units()->detach($unit->id);
            }

            $unit->group->record($host, GroupEvent::TYPE_MEMBERS, 'Removed', $name, $unit->group->path("units/{$unit->id}"), " from {$unit->name}");
        });
    }

    /** Where a request is handled: the Unit's page, or Members & hosts for staff. */
    private function placeOf(Group $group, GroupJoinRequest $request): string
    {
        return $request->isForStaff() ? $group->path('members') : $group->path("units/{$request->unit_id}");
    }
}