<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;

/**
 * POST /api/groups/{group}/activity-materials (docs/api-activities.md section 3): a .pptx or .pdf, up to 50 MB.
 */
class StoreActivityMaterialRequest extends FormRequest
{
    public const MAX_KILOBYTES = 51200;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'mimes:pptx,pdf', 'max:'.self::MAX_KILOBYTES],
        ];
    }

    public function messages(): array
    {
        return [
            'file.mimes' => 'Upload a .pptx or .pdf file.',
            'file.max' => 'The file can be up to 50 MB.',
        ];
    }
}
