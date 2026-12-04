<?php

namespace App\Http\Resources;

use App\Models\PracticeSession;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One practice session shown as a past event on Home's Week and Month views
 * (docs/api-home.md section 3).
 *
 * @mixin PracticeSession
 */
class HomeEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => 'practice-'.$this->id,
            'title' => $this->title,
            'kind' => 'past',
            'detail' => 'Solo practice',
            'starts_at' => $this->recorded_at->toIso8601String(),
            'where' => 'Solo',
            'status' => 'done',
            'score' => $this->score,
            'url' => '/practice',
        ];
    }
}