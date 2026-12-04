<?php

namespace App\Http\Resources\Groups;

use App\Models\GroupMember;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A Co-Host or Coach and the Units they're assigned to (docs/api-units.md section 6).
 * Load `user` and `units` before using it.
 *
 * @mixin GroupMember
 */
class StaffMemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->user->name,
            'role' => $this->role,
            'unit_ids' => $this->units->pluck('id')->values(),
        ];
    }
}