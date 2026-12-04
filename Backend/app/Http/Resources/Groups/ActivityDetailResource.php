<?php

namespace App\Http\Resources\Groups;

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Services\ActivityProgress;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One activity for its host (docs/api-activities.md section 5): the whole setup (to edit it) and, per Unit,
 * each Member with their latest submission. Load `units.members.user`, `material` and `submissions` first.
 *
 * @mixin Activity
 */
class ActivityDetailResource extends JsonResource
{
    /** @param  array<int, array{expected: int, submitted: int, finalized: int, average: ?int}>  $progress */
    public function __construct(Activity $activity, private readonly array $progress = [])
    {
        parent::__construct($activity);
    }

    public function toArray(Request $request): array
    {
        // Each member's latest attempt.
        $latest = $this->submissions->sortByDesc('attempt')->unique('group_member_id')->keyBy('group_member_id');

        return [
            'id' => $this->id,
            'title' => $this->title,
            'state' => $this->state(),
            'type' => $this->typeLabel(),
            'editable' => $this->isEditable(),
            'instructions' => $this->instructions,
            'time_limit_minutes' => $this->time_limit_minutes,
            'delivery_method' => $this->delivery_method,
            'delivery_goal' => $this->delivery_goal,
            'material_provider' => $this->material_provider,
            'material' => $this->material ? [
                'id' => $this->material->id,
                'name' => $this->material->original_name,
                'slides' => $this->material->slide_count,
            ] : null,
            'sections' => $this->sections ?? [],
            'topic' => $this->topic,
            'questions' => $this->questions ?? [],
            'criteria' => $this->criteria,
            'opens_at' => $this->opens_at->toIso8601String(),
            'due_at' => $this->due_at->toIso8601String(),
            'attempts' => $this->attempts,
            'notify' => $this->notify ?? [],
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            ...ActivityProgress::totals($this->progress),
            'units' => $this->units->map(fn (Unit $unit) => [
                'id' => $unit->id,
                'name' => $unit->name,
                'results_published_at' => $unit->pivot->results_published_at,
                ...($this->progress[$unit->id] ?? []),
                'members' => $unit->members->sortBy('user.name')->values()->map(fn (GroupMember $member) => [
                    'id' => $member->id,
                    'name' => $member->user->name,
                    'submission' => $this->submission($latest->get($member->id)),
                ]),
            ]),
        ];
    }

    private function submission(?ActivitySubmission $submission): ?array
    {
        return $submission ? [
            'id' => $submission->id,
            'attempt' => $submission->attempt,
            'status' => $submission->status,
            'ai_score' => $submission->ai_score,
            'final_score' => $submission->final_score,
            'submitted_at' => $submission->submitted_at->toIso8601String(),
        ] : null;
    }
}
