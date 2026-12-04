<?php

namespace App\Http\Requests\Home;

use Illuminate\Foundation\Http\FormRequest;

/**
 * GET /api/home/upcoming?limit= (docs/api-home.md section 2).
 */
class HomeUpcomingRequest extends FormRequest
{
    public const DEFAULT_LIMIT = 20;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'limit' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ];
    }

    public function limit(): int
    {
        return (int) $this->query('limit', self::DEFAULT_LIMIT);
    }
}