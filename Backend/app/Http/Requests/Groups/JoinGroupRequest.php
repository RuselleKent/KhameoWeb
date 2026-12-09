<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;

/**
 * GET /api/groups/lookup?code= and POST /api/groups/join { code } (docs/api-groups.md section 3).
 */
class JoinGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:32'],
            'message' => ['nullable', 'string', 'max:300'],
        ];
    }
}