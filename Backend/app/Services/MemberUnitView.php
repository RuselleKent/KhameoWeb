<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\Announcement;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Support\GroupViewer;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * What a private-group Member sees (docs/api-member-unit.md): their Unit, its live activities with
 * their own submission, the Unit leaderboard, and their progress. Scores show only after the host
 * publishes the Unit's results; until then a submission shows its AI draft.
 */
class MemberUnitView
{
    private ?Collection $activities = null;

    private ?Collection $mySubmissions = null;

    private ?Unit $myUnit = null;

    public function __construct(
        private readonly GroupViewer $viewer,
        private readonly UnitStanding $standing,
    ) {}

    /** The Member's Unit (a private-group Member is in one). 404 when they aren't in any. */
    public function unit(): Unit
    {
        $unitId = $this->viewer->unitIds()[0] ?? abort(404, 'You aren’t in a Unit of this group.');

        return $this->myUnit ??= Unit::with(['members.user', 'staff.user'])->findOrFail($unitId);
    }

    /** The Unit's live activities that have been released or are scheduled, newest due date first. */
    public function activities(): Collection
    {
        return $this->activities ??= $this->unit()->activities()
            ->active()
            ->live()
            ->with('units')
            ->orderByDesc('due_at')
            ->get();
    }

    /** The Member's latest submission per activity, keyed by activity id. */
    public function mySubmissions(): Collection
    {
        return $this->mySubmissions ??= ActivitySubmission::where('group_member_id', $this->viewer->membership->id)
            ->with('grader')
            ->orderByDesc('attempt')
            ->get()
            ->unique('activity_id')
            ->keyBy('activity_id');
    }

    /** One activity card for the Member: state, type, dates and their own status. */
    public function card(Activity $activity): array
    {
        $submission = $this->mySubmissions()->get($activity->id);
        $published = $this->publishedFor($activity);

        return [
            'id' => $activity->id,
            'title' => $activity->title,
            'state' => $activity->state(),
            'type' => $activity->typeLabel(),
            'opens_at' => $activity->opens_at->toIso8601String(),
            'due_at' => $activity->due_at->toIso8601String(),
            'attempts' => $activity->attempts,
            'results_published' => $published,
            'my_status' => $this->status($activity, $submission),
            'my_score' => $published ? $submission?->final_score : null,
            'my_submitted_at' => $submission?->submitted_at->toIso8601String(),
        ];
    }

    /**
     * not_started | submitted | graded (score out) | missed (locked without a submission) | upcoming
     */
    public function status(Activity $activity, ?ActivitySubmission $submission): string
    {
        return match (true) {
            $activity->state() === Activity::STATE_SCHEDULED => 'upcoming',
            $submission && $this->publishedFor($activity) && $submission->final_score !== null => 'graded',
            $submission !== null => 'submitted',
            $activity->due_at->isPast() => 'missed',
            default => 'not_started',
        };
    }

    /** True once the host published this activity's results for the Member's Unit. */
    public function publishedFor(Activity $activity): bool
    {
        $unit = $activity->units->firstWhere('id', $this->unit()->id);

        return $unit?->pivot->results_published_at !== null;
    }

    /** One activity's page for the Member (docs/api-member-unit.md section 2). */
    public function activity(Activity $activity): array
    {
        $unit = $this->unit();
        abort_unless($activity->units->contains('id', $unit->id) && $activity->isLive(), 404);

        $submission = $this->mySubmissions()->get($activity->id);
        $published = $this->publishedFor($activity);
        $activity->loadMissing('material');

        return [
            ...$this->card($activity),
            'unit' => ['id' => $unit->id, 'name' => $unit->name],
            'instructions' => $activity->instructions,
            'time_limit_minutes' => $activity->time_limit_minutes,
            'delivery_method' => $activity->delivery_method,
            'material_provider' => $activity->material_provider,
            'material' => $activity->material ? ['name' => $activity->material->original_name, 'slides' => $activity->material->slide_count] : null,
            'topic' => $activity->topic,
            'questions' => $activity->questions ?? [],
            'criteria' => $this->criteria($activity),
            'coach' => GroupInsights::staffNames($unit, GroupMember::ROLE_COACH) ?: null,
            'submission' => $submission ? [
                'id' => $submission->id,
                'attempt' => $submission->attempt,
                'status' => $submission->status,
                'submitted_at' => $submission->submitted_at->toIso8601String(),
                'ai_score' => $submission->ai_score,
                'final_score' => $published ? $submission->final_score : null,
                'scores' => $published ? $submission->scores : null,
                'feedback' => $published ? $submission->feedback : null,
                'graded_by' => $published ? $submission->grader?->name : null,
            ] : null,
        ];
    }

    /** The criteria as the Member reads them: each pillar and custom criterion with its weight. */
    public function criteria(Activity $activity): array
    {
        $pillars = collect($activity->criteria['pillars'] ?? [])
            ->filter(fn ($pillar) => $pillar['weight'] > 0)
            ->map(fn ($pillar) => [
                'id' => $pillar['id'],
                'label' => $pillar['name'],
                'weight' => $pillar['weight'],
                'description' => collect($pillar['factors'])->where('on', true)->pluck('name')->join(', '),
                'custom' => false,
            ]);

        $custom = collect($activity->criteria['custom'] ?? [])->map(fn ($item) => [
            'id' => $item['id'],
            'label' => $item['name'],
            'weight' => $item['weight'],
            'description' => trim(($item['description'] ?? '').' · graded by your Coach, no AI', ' ·'),
            'custom' => true,
        ]);

        return $pillars->concat($custom)->values()->all();
    }

    /** The Unit's leaderboard: each published activity's top 10, plus the Unit total. The Member's row is marked. */
    public function leaderboards(int $limit = 10): array
    {
        $unit = $this->unit();
        $me = $this->viewer->membership->id;
        $boards = [];

        foreach ($this->activities()->filter(fn (Activity $activity) => $this->publishedFor($activity)) as $activity) {
            $boards[] = [
                'id' => "activity-{$activity->id}",
                'label' => $activity->title,
                'rows' => $this->topWithMe($this->standing->activityRanking($unit, $activity->id), $me, $limit),
            ];
        }

        $total = collect($this->standing->standings($unit)['leaderboard'])->map(fn ($row) => ['member_id' => $row['member_id'], 'name' => $row['name'], 'score' => $row['average']])->all();
        $boards[] = ['id' => 'unit-total', 'label' => 'Unit total', 'rows' => $this->topWithMe($total, $me, $limit)];

        return $boards;
    }

    /** The top rows (ranked), plus the Member's own row when they're below the cut. */
    private function topWithMe(array $rows, int $me, int $limit): array
    {
        $ranked = collect($rows)->values()->map(fn ($row, $index) => [...$row, 'rank' => $index + 1, 'you' => $row['member_id'] === $me]);
        $top = $ranked->take($limit);
        $mine = $ranked->firstWhere('you', true);

        if ($mine && ! $top->contains('you', true)) {
            $top->push($mine);
        }

        return $top->map(fn ($row) => collect($row)->except('member_id')->all())->values()->all();
    }

    /** The Member's Overview (docs/api-member-unit.md section 1). */
    public function overview(): array
    {
        $unit = $this->unit();
        $cards = $this->activities()->map(fn (Activity $activity) => $this->card($activity));
        $open = $cards->where('state', Activity::STATE_OPEN)->whereIn('my_status', ['not_started']);
        $next = $cards->filter(fn ($card) => $card['state'] === Activity::STATE_OPEN)->sortBy('due_at')->first();
        $progress = $this->progress();
        $total = collect($this->leaderboards(3))->last();
        $latestFeedback = $this->mySubmissions()
            ->filter(fn (ActivitySubmission $submission) => $submission->feedback && $this->activities()->firstWhere('id', $submission->activity_id) && $this->publishedFor($this->activities()->firstWhere('id', $submission->activity_id)))
            ->sortByDesc('graded_at')
            ->first();

        return [
            'unit' => [
                'id' => $unit->id,
                'name' => $unit->name,
                'code' => $unit->code,
                'members' => $unit->members->count(),
                'coach' => GroupInsights::staffNames($unit, GroupMember::ROLE_COACH) ?: null,
                'co_host' => GroupInsights::staffNames($unit, GroupMember::ROLE_CO_HOST) ?: null,
                'primary_host' => $this->viewer->group->primaryHostMembership?->user->name,
            ],
            'stats' => [
                ['label' => 'Assigned to you', 'value' => $open->count().' open', 'note' => $open->pluck('title')->join(' · ') ?: 'Nothing waiting', 'highlight' => true],
                ['label' => 'Due next', 'value' => $next ? $this->day($next['due_at']) : '—', 'note' => $next['title'] ?? 'Nothing due'],
                ['label' => 'Unit total', 'value' => $progress['average'] !== null ? number_format($progress['average'], 1) : '—', 'note' => "Average of {$progress['graded']} graded"],
                ['label' => "Rank in {$unit->name}", 'value' => $progress['rank'] ? "#{$progress['rank']} of {$progress['ranked']}" : '—', 'note' => 'Unit total leaderboard'],
            ],
            'activities' => $cards->values(),
            'leaderboard' => $total['rows'],
            'coach_feedback' => $latestFeedback ? [
                'activity' => $this->activities()->firstWhere('id', $latestFeedback->activity_id)->title,
                'score' => $latestFeedback->final_score,
                'text' => $latestFeedback->feedback,
                'by' => $latestFeedback->grader?->name,
            ] : null,
            'coming_up' => $cards->filter(fn ($card) => in_array($card['state'], [Activity::STATE_OPEN, Activity::STATE_SCHEDULED], true))
                ->sortBy('due_at')->take(4)->map(fn ($card) => [
                    'id' => $card['id'],
                    'date' => $this->day($card['due_at']),
                    'title' => $card['title'],
                    'status' => ['upcoming' => 'Not open yet', 'not_started' => 'Not started', 'submitted' => 'Submitted'][$card['my_status']] ?? '',
                ])->values(),
            'announcements' => $this->viewer->group->announcements()->visibleTo([$unit->id])->with(['author', 'units'])->limit(3)->get()
                ->map(fn (Announcement $announcement) => [
                    'id' => $announcement->id,
                    'author' => $announcement->author?->name ?? 'Khameo',
                    'audience' => $announcement->units->isEmpty() ? 'All Units' : $announcement->units->pluck('name')->join(', '),
                    'body' => $announcement->body,
                    'created_at' => $announcement->created_at->toIso8601String(),
                ]),
        ];
    }

    /** "My progress" (docs/api-member-unit.md section 4). */
    public function progress(): array
    {
        $unit = $this->unit();
        $standings = $this->standing->standings($unit);
        $me = $this->viewer->membership->id;
        $rank = collect($standings['leaderboard'])->firstWhere('member_id', $me);

        $rows = $this->activities()->sortBy('due_at')->map(function (Activity $activity) {
            $submission = $this->mySubmissions()->get($activity->id);
            $published = $this->publishedFor($activity);
            $status = $this->status($activity, $submission);

            return [
                'id' => $activity->id,
                'activity' => $activity->title,
                'due_at' => $activity->due_at->toIso8601String(),
                'scores' => $published && $submission?->final_score !== null ? $this->pillarScores($activity, $submission) : null,
                'final' => $published ? $submission?->final_score : null,
                'status' => match (true) {
                    $published && $submission?->final_score !== null => 'published',
                    $status === 'missed' => 'missed',
                    $activity->state() === Activity::STATE_LOCKED && $submission !== null => 'grading',
                    default => 'open',
                },
                'state' => $activity->state(),
                'submitted' => $submission !== null,
            ];
        })->values();

        $graded = $rows->whereNotNull('final');
        $pillarAverages = collect(['content', 'delivery', 'structure', 'engagement'])
            ->mapWithKeys(fn ($pillar) => [$pillar => GroupInsights::average($graded->pluck("scores.{$pillar}"))])
            ->filter(fn ($value) => $value !== null);

        // Factors from the AI analysis of the Member's graded submissions, weakest first.
        $factorNames = collect($this->activities()->first()?->criteria['pillars'] ?? [])->flatMap(fn ($pillar) => collect($pillar['factors'])->pluck('name', 'id'));
        $factors = $this->mySubmissions()
            ->filter(fn (ActivitySubmission $submission) => $graded->contains('id', $submission->activity_id))
            ->flatMap(fn (ActivitySubmission $submission) => collect($submission->analysis['factors'] ?? [])->map(fn ($score, $factor) => compact('factor', 'score')))
            ->groupBy('factor')
            ->map(fn ($scores, $factor) => ['name' => $factorNames[$factor] ?? ucfirst($factor), 'score' => (int) round($scores->avg('score'))])
            ->sortBy('score')
            ->take(3)
            ->values();

        $average = GroupInsights::average($graded->pluck('final'));

        return [
            'average' => $average,
            'graded' => $graded->count(),
            'total' => $rows->where('state', '!=', Activity::STATE_SCHEDULED)->count(),
            'rank' => $rank ? collect($standings['leaderboard'])->search(fn ($row) => $row['member_id'] === $me) + 1 : null,
            'ranked' => count($standings['leaderboard']),
            'unit' => $unit->name,
            'strongest' => $pillarAverages->isEmpty() ? null : ['pillar' => ucfirst($pillarAverages->sortDesc()->keys()->first()), 'score' => $pillarAverages->max()],
            'weakest' => $pillarAverages->isEmpty() ? null : ['pillar' => ucfirst($pillarAverages->sort()->keys()->first()), 'score' => $pillarAverages->min()],
            'rows' => $rows,
            'factors' => $factors,
        ];
    }

    /** The Member's final score per pillar and custom criterion (the grader's, or the AI draft's). */
    private function pillarScores(Activity $activity, ActivitySubmission $submission): array
    {
        $scores = [];
        foreach (['content', 'delivery', 'structure', 'engagement'] as $pillar) {
            $scores[$pillar] = GroupInsights::pillarScore($submission, $pillar);
        }
        $custom = collect($activity->criteria['custom'] ?? [])->map(fn ($item) => $submission->scores[$item['id']] ?? null)->filter(fn ($score) => $score !== null);
        $scores['custom'] = $custom->isEmpty() ? null : (int) round($custom->avg());

        return $scores;
    }

    private function day(string $iso): string
    {
        return CarbonImmutable::parse($iso)->setTimezone(config('khameo.timezone'))->format('M j');
    }
}
