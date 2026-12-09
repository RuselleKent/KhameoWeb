<?php

namespace App\Http\Resources\Groups;

use App\Models\Activity;
use App\Models\Unit;
use App\Services\ActivityProgress;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One activity on the Activities list (docs/api-activities.md section 1).
 * Load `units` and `creator` first; `$progress` is this activity's numbers per Unit from ActivityProgress.
 *
 * @mixin Activity
 */
class ActivityCardResource extends JsonResource
{
    /** @param  array<int, array{expected: int, submitted: int, finalized: int, average: ?int}>  $progress */
    public function __construct(Activity $activity, private readonly array $progress = [])
    {
        parent::__construct($activity);
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'state' => $this->state(),
            'type' => $this->typeLabel(),
            'delivery_method' => $this->delivery_method,
            'approval' => $this->approval,
            'review_note' => $this->review_note,
            'created_by' => $this->creator?->name,
            'mine' => $this->created_by === $request->user()?->id,
            'opens_at' => $this->opens_at->toIso8601String(),
            'due_at' => $this->due_at->toIso8601String(),
            'units' => $this->units->map(fn (Unit $unit) => [
                'id' => $unit->id,
                'name' => $unit->name,
                'results_published' => $unit->pivot->results_published_at !== null,
            ]),
            ...ActivityProgress::totals($this->progress),
        ];
    }
}
