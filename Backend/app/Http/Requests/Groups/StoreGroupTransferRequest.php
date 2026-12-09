<?php

namespace App\Http\Requests\Groups;

use App\Models\Group;
use App\Models\GroupTransfer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * POST /api/groups/{group}/transfers { host_id, my_role, confirm_name } (docs/api-group-settings.md section 5).
 * `host_id` is the user who'd become Primary Host; `confirm_name` must match the group's name.
 */
class StoreGroupTransferRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'host_id' => ['required', 'integer'],
            'my_role' => ['required', Rule::in(GroupTransfer::NEXT_ROLES)],
            'confirm_name' => ['required', 'string'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                /** @var Group $group */
                $group = $this->route('group');

                if (trim((string) $this->input('confirm_name')) !== $group->name) {
                    $validator->errors()->add('confirm_name', 'Type the group’s name exactly as it’s shown.');
                }
            },
        ];
    }
}
