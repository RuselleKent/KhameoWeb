<?php

namespace App\Http\Resources\Groups;

use App\Models\GroupMember;
use App\Models\Unit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One Unit on the Units list (docs/api-units.md section 1).
 * Load `staff.user` and count `members` before using it.
 *
 * @mixin Unit
 */
class UnitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'code' => $this->code,
            'join_link' => $this->joinLink(),
            'status' => $this->status,
            'created_at' => $this->created_at->toIso8601String(),
            'member_count' => $this->members_count,
            'coaches' => $this->staffNames(GroupMember::ROLE_COACH),
            'co_hosts' => $this->staffNames(GroupMember::ROLE_CO_HOST),
            'pending_requests' => $this->whenCounted('joinRequests'),
        ];
    }

    /** @return array<string> */
    private function staffNames(string $role): array
    {
        return $this->staff->where('role', $role)->map(fn (GroupMember $member) => $member->user->name)->values()->all();
    }
}