<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Services\GroupInsights;
use App\Support\GroupViewer;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Grading in a private group (docs/api-grading.md): the Review queue, one submission, and saving a grade.
 * Coaches grade their Units; Co-Hosts too when allowed; the Primary Host grades every Unit.
 * The AI draft (from the Brain) is a starting point: the grader's scores make the final score.
 */
class GradingController extends Controller
{
    /** GET /api/groups/{group}/review-queue */
    public function queue(Request $request, Group $group): JsonResponse
    {
        $viewer = $this->grader($request, $group);
        $insights = new GroupInsights($viewer);
        $ungraded = $insights->ungraded()->sortBy('submitted_at')->values();
        $submitted = $insights->submissions()->filter(fn ($submission) => ! $submission->activity->opens_at->isFuture());
        $graded = $insights->submissions()->whereNotNull('final_score');
        $grading = $insights->grading();
        $expected = $grading->sum('expected');
        $weekStart = CarbonImmutable::now(config('khameo.timezone'))->startOfWeek()->utc();

        // Members with two or more missed activities (locked, nothing submitted).
        $missed = [];
        foreach ($insights->activities()->filter(fn (Activity $activity) => $activity->due_at->isPast()) as $activity) {
            foreach ($activity->units->whereIn('id', $insights->unitIds()) as $unit) {
                $done = $insights->submissions()->where('activity_id', $activity->id)->pluck('group_member_id');
                foreach ($insights->units()->firstWhere('id', $unit->id)->members as $member) {
                    if (! $done->contains($member->id)) {
                        $missed[$member->id] = ['name' => $member->user->name, 'count' => ($missed[$member->id]['count'] ?? 0) + 1];
                    }
                }
            }
        }

        return response()->json([
            'stats' => [
                ['label' => 'To review', 'value' => $ungraded->count(), 'note' => $ungraded->isNotEmpty() ? 'Oldest from '.$ungraded->first()->submitted_at->setTimezone(config('khameo.timezone'))->format('M j') : 'All caught up', 'highlight' => true],
                ['label' => 'Submitted', 'value' => $submitted->count().' of '.$expected, 'note' => 'Across '.$grading->pluck('activity_id')->unique()->count().' activities'],
                ['label' => 'Average', 'value' => GroupInsights::average($graded->pluck('final_score')) ?? '—', 'note' => 'Graded scores only'],
                ['label' => 'Graded this week', 'value' => $graded->filter(fn ($submission) => $submission->graded_by === $viewer->user->id && $submission->graded_at?->gte($weekStart))->count(), 'note' => 'By you'],
            ],
            'units' => $insights->units()->map(fn ($unit) => ['id' => $unit->id, 'label' => $unit->name, 'count' => $ungraded->where('unit_id', $unit->id)->count()])->values(),
            'queue' => $ungraded->map(fn (ActivitySubmission $submission) => [
                'id' => $submission->id,
                'member' => $submission->member->user->name,
                'activity' => $submission->activity->title,
                'unit_id' => $submission->unit_id,
                'unit' => $insights->units()->firstWhere('id', $submission->unit_id)?->name,
                'submitted_at' => $submission->submitted_at->toIso8601String(),
                'ai_score' => $submission->ai_score,
                'flag' => $submission->status === ActivitySubmission::STATUS_FAILED ? 'AI evaluation failed' : ($submission->scores ? 'Draft saved' : null),
            ])->values(),
            'attention' => collect($missed)->filter(fn ($row) => $row['count'] >= 2)->sortByDesc('count')->take(5)->map(fn ($row) => ['name' => $row['name'], 'reason' => "{$row['count']} missing submissions"])->values(),
            'activities' => $insights->activities()->filter(fn (Activity $activity) => ! $activity->opens_at->isFuture())->take(4)->map(function (Activity $activity) use ($grading) {
                $rows = $grading->where('activity_id', $activity->id);

                return [
                    'id' => $activity->id,
                    'title' => $activity->title,
                    'due_at' => $activity->due_at->toIso8601String(),
                    'state' => $activity->state(),
                    'submitted' => $rows->sum('submitted'),
                    'expected' => $rows->sum('expected'),
                    'graded' => $rows->sum('graded'),
                ];
            })->values(),
        ]);
    }

    /** GET /api/groups/{group}/submissions/{submission} */
    public function show(Request $request, Group $group, ActivitySubmission $submission): JsonResponse
    {
        $viewer = $this->grader($request, $group);
        $viewer->requireUnit((int) $submission->unit_id);

        return response()->json($this->present($viewer, $submission));
    }

    /**
     * PUT /api/groups/{group}/submissions/{submission}/grade { scores, notes, feedback, submit }
     * Without `submit` it's a draft (nothing changes for the member). With it, the final score is worked out
     * from the scores and their weights, and counts once the host publishes the Unit's results.
     */
    public function grade(Request $request, Group $group, ActivitySubmission $submission): JsonResponse
    {
        $viewer = $this->grader($request, $group);
        $viewer->requireUnit((int) $submission->unit_id);
        $activity = $submission->activity()->with('units')->first();

        abort_if($activity->units->firstWhere('id', $submission->unit_id)?->pivot->results_published_at !== null, 409, 'Results are already published, so this grade can’t change.');

        $data = $request->validate([
            'scores' => ['present', 'array'],
            'scores.*' => ['nullable', 'integer', 'between:0,100'],
            'notes' => ['present', 'array', 'max:50'],
            'notes.*.time' => ['required', 'integer', 'min:0'],
            'notes.*.text' => ['nullable', 'string', 'max:300'],
            'feedback' => ['nullable', 'string', 'max:2000'],
            'submit' => ['required', 'boolean'],
        ]);

        $criteria = $this->criteria($activity, $submission);
        $scores = collect($criteria)->mapWithKeys(fn ($item) => [$item['id'] => $data['scores'][$item['id']] ?? null])->all();

        if ($data['submit']) {
            $missing = collect($criteria)->first(fn ($item) => $scores[$item['id']] === null && $item['ai'] === null);
            if ($missing) {
                throw ValidationException::withMessages(['scores' => "Score {$missing['label']} before you submit."]);
            }
        }

        $submission->fill([
            'scores' => $scores,
            'notes' => collect($data['notes'])->map(fn ($note) => ['time' => (int) $note['time'], 'text' => trim($note['text'] ?? '')])->sortBy('time')->values()->all(),
            'feedback' => $data['feedback'] ?? null,
        ]);

        if ($data['submit']) {
            $submission->final_score = $this->weighted($criteria, fn ($item) => $scores[$item['id']] ?? $item['ai']);
            $submission->graded_by = $viewer->user->id;
            $submission->graded_at = now();
        }

        $submission->save();

        if ($data['submit']) {
            $group->record($viewer->user, GroupEvent::TYPE_ACTIVITIES, 'Graded', $submission->member->user->name, $group->path("activities/{$activity->id}"), " on {$activity->title}");
        }

        return response()->json($this->present($viewer, $submission->fresh()));
    }

    /** Coaches, Co-Hosts who may grade, and the Primary Host of a private group. */
    private function grader(Request $request, Group $group): GroupViewer
    {
        $viewer = GroupViewer::for($group, $request->user());
        abort_if($group->isPublic(), 404);
        $viewer->authorize('grade', 'You can’t grade submissions in this group.');

        return $viewer;
    }

    /** The submission as the grading screen shows it. */
    private function present(GroupViewer $viewer, ActivitySubmission $submission): array
    {
        $submission->loadMissing(['member.user', 'unit', 'grader']);
        $activity = $submission->activity()->with('units')->first();
        $criteria = $this->criteria($activity, $submission);
        $analysis = $submission->analysis ?? [];
        $published = $activity->units->firstWhere('id', $submission->unit_id)?->pivot->results_published_at !== null;

        // Previous and next in the queue (same order as the Review queue: oldest first).
        $queue = (new GroupInsights($viewer))->ungraded()->sortBy('submitted_at')->pluck('id')->values();
        $position = $queue->search($submission->id);

        return [
            'id' => $submission->id,
            'group' => $viewer->group->name,
            'member' => $submission->member->user->name,
            'unit' => $submission->unit?->name,
            'activity' => ['id' => $activity->id, 'title' => $activity->title, 'type' => $activity->typeLabel(), 'due_at' => $activity->due_at->toIso8601String()],
            'attempt' => $submission->attempt,
            'attempts' => $activity->attempts,
            'submitted_at' => $submission->submitted_at->toIso8601String(),
            'status' => $submission->status,
            'prompt' => $analysis['prompt'] ?? ($activity->questions[0] ?? $activity->topic ?? $activity->instructions),
            'duration_seconds' => $analysis['duration_seconds'] ?? null,
            'time_limit_minutes' => $activity->time_limit_minutes,
            'telemetry' => $analysis['telemetry'] ?? [],
            'transcript' => $analysis['transcript'] ?? [],
            'ai_score' => $submission->ai_score,
            'criteria' => $criteria,
            'notes' => $submission->notes ?? [],
            'feedback' => $submission->feedback ?? '',
            'final_score' => $submission->final_score,
            'graded_by' => $submission->grader?->name,
            'graded_at' => $submission->graded_at?->toIso8601String(),
            'locked' => $published,
            'previous_id' => $position !== false && $position > 0 ? $queue[$position - 1] : null,
            'next_id' => $position !== false ? ($queue[$position + 1] ?? null) : $queue->first(),
        ];
    }

    /** The four pillars (AI drafts them) and the custom criteria (graded by hand), with the grader's saved scores. */
    private function criteria(Activity $activity, ActivitySubmission $submission): array
    {
        $ai = $submission->aiPillars();
        $saved = $submission->scores ?? [];

        $pillars = collect($activity->criteria['pillars'] ?? [])->filter(fn ($pillar) => $pillar['weight'] > 0)->map(fn ($pillar) => [
            'id' => $pillar['id'],
            'label' => $pillar['name'],
            'weight' => $pillar['weight'],
            'ai' => $ai[$pillar['id']] ?? null,
            'yours' => $saved[$pillar['id']] ?? null,
            'custom' => false,
        ]);

        $custom = collect($activity->criteria['custom'] ?? [])->map(fn ($item) => [
            'id' => $item['id'],
            'label' => $item['name'],
            'weight' => $item['weight'],
            'ai' => null,
            'yours' => $saved[$item['id']] ?? null,
            'custom' => true,
        ]);

        return $pillars->concat($custom)->values()->all();
    }

    /** Σ(score × weight) ÷ Σ(weight), rounded. */
    private function weighted(array $criteria, callable $scoreOf): int
    {
        $weight = array_sum(array_column($criteria, 'weight')) ?: 1;

        return (int) round(collect($criteria)->sum(fn ($item) => ($scoreOf($item) ?? 0) * $item['weight']) / $weight);
    }
}
