<?php

namespace App\Http\Resources\Groups;

use App\Models\GroupJoinRequest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One pending join request (docs/api-groups.md section 5). Only the Primary Host sees these.
 *
 * @mixin GroupJoinRequest
 */
class JoinRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->user->name,
            'email' => $this->user->email,
            'unit' => $this->unit ? ['id' => $this->unit->id, 'name' => $this->unit->name] : null,
            'message' => $this->message,
            'sent_at' => $this->created_at->toIso8601String(),
        ];
    }
}
