<?php

namespace App\Http\Requests\Groups;

use App\Models\Group;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * POST /api/groups (multipart) (docs/api-groups.md section 8): a verified Host creates a group.
 */
class StoreGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:40'],
            'description' => ['required', 'string', 'min:20', 'max:1000'],
            'category' => ['required', 'string', Rule::in(Group::CATEGORIES)],
            'privacy' => ['required', Rule::in([Group::PRIVACY_PRIVATE, Group::PRIVACY_PUBLIC])],
            'kind' => ['required', Rule::in([Group::KIND_SCHOOL, Group::KIND_COMMUNITY])],
            'organization' => ['nullable', 'required_if:kind,school', 'string', 'max:120'],
            'cover' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ];
    }

    public function messages(): array
    {
        return [
            'description.min' => 'Add at least 20 characters so people know what the group is for.',
            'organization.required_if' => 'Enter the school’s name.',
            'cover.max' => 'The cover must be 5 MB or smaller.',
        ];
    }
}
