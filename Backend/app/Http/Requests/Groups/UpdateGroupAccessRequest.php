<?php

namespace App\Http\Requests\Groups;

use App\Models\Group;
use Illuminate\Foundation\Http\FormRequest;

/**
 * PATCH /api/groups/{group}/access { rules: { …one or more } } (docs/api-group-settings.md section 3).
 * Only the rules that belong to this kind of group are accepted.
 */
class UpdateGroupAccessRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var Group $group */
        $group = $this->route('group');
        $keys = array_keys($group->isPublic() ? Group::PUBLIC_SETTINGS : Group::PRIVATE_SETTINGS);

        return [
            'rules' => ['required', 'array:'.implode(',', $keys)],
            ...collect($keys)->mapWithKeys(fn ($key) => ["rules.{$key}" => ['sometimes', 'boolean']])->all(),
        ];
    }

    public function messages(): array
    {
        return [
            'rules.array' => 'One of these settings doesn’t exist for this group.',
        ];
    }
}
