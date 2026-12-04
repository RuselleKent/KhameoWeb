<?php

namespace App\Http\Requests\Groups;

use App\Models\Unit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * PATCH /api/groups/{group}/units/{unit} (docs/api-units.md section 4). Send only what changes.
 */
class UpdateUnitRequest extends FormRequest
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
            'name' => ['sometimes', 'required', 'string', 'max:60', Rule::unique('units')->where('group_id', $unit->group_id)->ignore($unit->id)],
            'description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'status' => ['sometimes', 'required', Rule::in([Unit::STATUS_ACTIVE, Unit::STATUS_CLOSED, Unit::STATUS_ARCHIVED])],
        ];
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'This group already has a Unit with this name.',
        ];
    }
}