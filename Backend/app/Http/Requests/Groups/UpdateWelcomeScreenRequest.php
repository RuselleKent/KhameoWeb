<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * PUT /api/groups/{group}/welcome (docs/api-group-settings.md section 2).
 */
class UpdateWelcomeScreenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'enabled' => ['required', 'boolean'],
            'title' => ['nullable', 'string', 'max:60'],
            'message' => ['nullable', 'string', 'max:600'],
            'rules' => ['present', 'array', 'max:10'],
            'rules.*.id' => ['required', 'string', 'max:40'],
            'rules.*.text' => ['required', 'string', 'max:120'],
            'mustAgree' => ['required', 'boolean'],
            'reagreeOnChange' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'rules.*.text.required' => 'Write the rule or remove it.',
            'rules.max' => 'Keep it to 10 rules.',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($this->boolean('enabled') && trim((string) $this->input('title')) === '') {
                    $validator->errors()->add('title', 'Give the welcome screen a title.');
                }
            },
        ];
    }
}
