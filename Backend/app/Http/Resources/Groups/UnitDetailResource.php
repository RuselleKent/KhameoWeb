<?php

namespace App\Http\Resources\Groups;

use App\Models\GroupMember;
use App\Models\Unit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One Unit's page (docs/api-units.md section 3): its facts, Members, staff and join requests.
 * Load `members.user`, `staff.user` and `joinRequests.user` before using it.
 *
 * @mixin Unit
 */
class UnitDetailResource extends JsonResource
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
            'members' => $this->members->sortBy('user.name')->values()->map(fn (GroupMember $member) => [
                'id' => $member->id,
                'name' => $member->user->name,
                'joined_at' => $member->joined_at->toIso8601String(),
            ]),
            'staff' => $this->staff->sortBy('user.name')->values()->map(fn (GroupMember $member) => [
                'id' => $member->id,
                'name' => $member->user->name,
                'role' => $member->role,
            ]),
            'requests' => JoinRequestResource::collection($this->joinRequests),
        ];
    }
}