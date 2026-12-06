<?php

namespace App\Services;

use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Models\GroupTransfer;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Handing a group to another Host (docs/api-group-settings.md section 5).
 * Only verified Hosts already in the group can take over. They accept or decline from the group's banner.
 */
class GroupTransferService
{
    /** Verified Hosts in the group (not the Primary Host) who can become Primary Host. */
    public function candidates(Group $group): array
    {
        return $group->members()
            ->active()
            ->where('role', '!=', GroupMember::ROLE_PRIMARY_HOST)
            ->whereHas('user', fn ($users) => $users->where('host_status', User::HOST_VERIFIED))
            ->with('user')
            ->get()
            ->sortBy('user.name')
            ->map(fn (GroupMember $member) => [
                'id' => $member->user->id,
                'name' => $member->user->name,
                'role' => GroupMember::ROLE_LABELS[$member->role],
            ])
            ->values()
            ->all();
    }

    /** Asks one candidate to take over. An older request to the same person is replaced. */
    public function request(Group $group, User $from, User $to, string $nextRole): GroupTransfer
    {
        return DB::transaction(function () use ($group, $from, $to, $nextRole) {
            $group->transfers()->where('to_user_id', $to->id)->delete();

            $transfer = $group->transfers()->create([
                'from_user_id' => $from->id,
                'to_user_id' => $to->id,
                'next_role' => $nextRole,
                'status' => GroupTransfer::STATUS_WAITING,
            ]);

            $group->record($from, GroupEvent::TYPE_SETTINGS, 'Asked to transfer ownership to', $to->name, $group->path('members'));

            return $transfer;
        });
    }

    /** The new Primary Host takes over; the old one gets the role they chose (or leaves). */
    public function accept(GroupTransfer $transfer, User $newHost): void
    {
        DB::transaction(function () use ($transfer, $newHost) {
            $group = $transfer->group;
            $newMembership = $group->membershipOf($newHost);
            $oldMembership = $group->members()->where('user_id', $transfer->from_user_id)->first();

            // The Primary Host sees every Unit, so their own Unit assignments go.
            $newMembership->units()->detach();
            $newMembership->forceFill(['role' => GroupMember::ROLE_PRIMARY_HOST])->save();

            if ($oldMembership) {
                if ($transfer->next_role === 'leave') {
                    $oldMembership->units()->detach();
                    $oldMembership->delete();
                } else {
                    $oldMembership->forceFill(['role' => $transfer->next_role])->save();
                }
            }

            $transfer->forceFill(['status' => GroupTransfer::STATUS_ACCEPTED, 'responded_at' => now()])->save();
            // Any other open request is no longer needed.
            $group->transfers()->waiting()->whereKeyNot($transfer->id)->delete();

            $group->record($newHost, GroupEvent::TYPE_MEMBERS, 'Became the Primary Host of', $group->name, $group->path());
        });
    }

    public function decline(GroupTransfer $transfer, User $host): void
    {
        $transfer->forceFill(['status' => GroupTransfer::STATUS_DECLINED, 'responded_at' => now()])->save();
        $transfer->group->record($host, GroupEvent::TYPE_SETTINGS, 'Declined to take over', $transfer->group->name);
    }
}
