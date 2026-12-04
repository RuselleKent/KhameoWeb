<?php

namespace App\Http\Requests\Home;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * GET /api/home/events?from=&to= (docs/api-home.md section 3).
 * The calendar asks for one month at a time, so a range longer than 62 days is refused.
 */
class HomeEventsRequest extends FormRequest
{
    public const MAX_RANGE_DAYS = 62;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'from' => ['required', 'date'],
            'to' => ['required', 'date', 'after:from'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                if ($this->rangeStart()->diffInDays($this->rangeEnd()) > self::MAX_RANGE_DAYS) {
                    $validator->errors()->add('to', 'Ask for '.self::MAX_RANGE_DAYS.' days or fewer at a time.');
                }
            },
        ];
    }

    public function rangeStart(): CarbonImmutable
    {
        return CarbonImmutable::parse($this->query('from'));
    }

    public function rangeEnd(): CarbonImmutable
    {
        return CarbonImmutable::parse($this->query('to'));
    }
}