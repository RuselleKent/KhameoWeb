<?php

namespace App\Http\Requests\Groups;

use App\Models\Group;
use App\Models\GroupMember;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * PUT /api/groups/{group}/staff (docs/api-units.md section 6).
 * { "assignments": [{ "member_id": 12, "unit_ids": [1, 2] }, …] } for the group's Co-Hosts and Coaches.
 */
class UpdateStaffAssignmentsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var Group $group */
        $group = $this->route('group');

        return [
            'assignments' => ['required', 'array'],
            'assignments.*.member_id' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('group_members', 'id')
                    ->where('group_id', $group->id)
                    ->where('status', GroupMember::STATUS_ACTIVE)
                    ->whereIn('role', GroupMember::STAFF_ROLES),
            ],
            'assignments.*.unit_ids' => ['present', 'array'],
            'assignments.*.unit_ids.*' => ['integer', Rule::exists('units', 'id')->where('group_id', $group->id)],
        ];
    }
}