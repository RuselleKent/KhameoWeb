<?php

namespace App\Http\Requests\Groups;

use App\Models\GroupMember;
use App\Models\Unit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * PUT /api/groups/{group}/units/{unit}/staff { member_ids } (docs/api-units.md section 5).
 * The full list of Co-Hosts and Coaches for this Unit; anyone left out is unassigned.
 */
class UpdateUnitStaffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var Unit $unit */
        $unit = $this->route('unit');

        return [
            'member_ids' => ['present', 'array'],
            'member_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('group_members', 'id')
                    ->where('group_id', $unit->group_id)
                    ->where('status', GroupMember::STATUS_ACTIVE)
                    ->whereIn('role', GroupMember::STAFF_ROLES),
            ],
        ];
    }
}