<?php

namespace App\Http\Requests\Groups;

use App\Models\Group;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * POST /api/groups/{group}/profile (multipart) (docs/api-group-settings.md section 1).
 * `cover` and `logo` are optional new images; `remove_cover` / `remove_logo` take the current one away.
 */
class UpdateGroupProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:40'],
            'tagline' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'category' => ['required', 'string', Rule::in(Group::CATEGORIES)],
            'cover' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:2048'],
            'remove_cover' => ['sometimes', 'boolean'],
            'remove_logo' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'cover.max' => 'The cover must be 5 MB or smaller.',
            'logo.max' => 'The logo must be 2 MB or smaller.',
            'cover.mimes' => 'Upload a JPG or PNG.',
            'logo.mimes' => 'Upload a JPG or PNG.',
        ];
    }
}
