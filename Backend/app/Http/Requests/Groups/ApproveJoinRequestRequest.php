<?php

namespace App\Http\Requests\Groups;

use App\Models\GroupJoinRequest;
use App\Models\GroupMember;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * POST /api/groups/{group}/join-requests/{joinRequest}/approve (docs/api-groups.md section 5).
 * A staff request needs a role (Co-Host or Coach) and at least one of the group's Units.
 * A Unit request needs nothing: they become a Member of the Unit they asked for.
 */
class ApproveJoinRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var GroupJoinRequest $joinRequest */
        $joinRequest = $this->route('joinRequest');

        if (! $joinRequest->isForStaff()) {
            return [];
        }

        return [
            'role' => ['required', Rule::in(GroupMember::STAFF_ROLES)],
            'unit_ids' => ['required', 'array', 'min:1'],
            'unit_ids.*' => ['integer', Rule::exists('units', 'id')->where('group_id', $joinRequest->group_id)],
        ];
    }

    public function messages(): array
    {
        return [
            'role.required' => 'Pick Co-Host or Coach.',
            'unit_ids.required' => 'Pick at least one Unit.',
            'unit_ids.min' => 'Pick at least one Unit.',
        ];
    }
}