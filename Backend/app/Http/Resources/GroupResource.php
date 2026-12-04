<?php

namespace App\Http\Resources;

use App\Models\Group;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One group as the app sees it (docs/api-groups.md section 1 and 2).
 * `my_role` is the signed-in user's role in this group; the app picks its tabs from it.
 *
 * @mixin Group
 */
class GroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'privacy' => $this->privacy,
            'kind' => $this->kind,
            'organization' => $this->organization,
            'status' => $this->status,
            'member_count' => $this->whenCounted('members', $this->members_count),
            'my_role' => $this->whenLoaded('myMembership', fn () => $this->myMembership->role),
            'primary_host' => $this->whenLoaded('primaryHostMembership', fn () => [
                'id' => $this->primaryHostMembership->user->id,
                'name' => $this->primaryHostMembership->user->name,
            ]),
        ];
    }
}