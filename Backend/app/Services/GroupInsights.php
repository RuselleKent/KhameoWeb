<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\GroupJoinRequest;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Support\GroupViewer;
use Illuminate\Support\Collection;

/**
 * Numbers about a private group, limited to the Units the viewer sees (docs/api-overview.md):
 * the Primary Host sees every Unit, a Co-Host or Coach their assigned ones.
 * Each member's latest attempt is their submission.
 */
class GroupInsights
{
    private ?Collection $units = null;

    private ?Collection $activities = null;

    private ?Collection $submissions = null;

    public function __construct(private readonly GroupViewer $viewer) {}

    /** The Units in view (not archived), with their Members and staff. */
    public function units(): Collection
    {
        return $this->units ??= $this->viewer->group->units()->current()
            ->when($this->viewer->unitIds() !== null, fn ($query) => $query->whereKey($this->viewer->unitIds()))
            ->with(['members.user', 'staff.user'])
            ->get();
    }

    public function unitIds(): array
    {
        return $this->units()->pluck('id')->all();
    }

    /** Live activities given to at least one Unit in view, newest due date first. */
    public function activities(): Collection
    {
        return $this->activities ??= $this->viewer->group->activities()
            ->active()
            ->live()
            ->whereHas('units', fn ($units) => $units->whereIn('units.id', $this->unitIds()))
            ->with('units')
            ->get();
    }

    /** Each member's latest submission in the Units in view, with its activity. */
    public function submissions(): Collection
    {
        return $this->submissions ??= ActivitySubmission::query()
            ->whereIn('activity_id', $this->activities()->pluck('id'))
            ->whereIn('unit_id', $this->unitIds())
            ->with(['member.user', 'grader'])
            ->orderByDesc('attempt')
            ->get()
            ->unique(fn (ActivitySubmission $submission) => $submission->activity_id.':'.$submission->group_member_id)
            ->each(fn (ActivitySubmission $submission) => $submission->setRelation('activity', $this->activities()->firstWhere('id', $submission->activity_id)))
            ->values();
    }

    /** Submissions waiting for a grade (from activities that have opened). */
    public function ungraded(): Collection
    {
        return $this->submissions()->whereNull('final_score')->filter(fn (ActivitySubmission $submission) => ! $submission->activity->opens_at->isFuture())->values();
    }

    /** Join requests waiting for a Unit in view (the Primary Host also gets staff requests). */
    public function joinRequests(): Collection
    {
        return $this->viewer->group->joinRequests()->pending()
            ->where(function ($query) {
                $query->whereIn('unit_id', $this->unitIds());
                if ($this->viewer->isPrimaryHost()) {
                    $query->orWhereNull('unit_id');
                }
            })
            ->with(['user', 'unit'])
            ->get();
    }

    /** Coaches' activities waiting for approval, for Units in view. */
    public function pendingApprovals(): Collection
    {
        return $this->viewer->group->activities()
            ->where('approval', Activity::APPROVAL_PENDING)
            ->active()
            ->where(function ($query) {
                $query->whereHas('units', fn ($units) => $units->whereIn('units.id', $this->unitIds()))->orWhereDoesntHave('units');
            })
            ->with(['creator', 'units'])
            ->get();
    }

    /**
     * Every activity × Unit that has opened: its grading progress and whether results can be published.
     * result: 'published' | 'ready' | 'blocked' (grades missing) | 'waiting' (still open).
     */
    public function grading(): Collection
    {
        $rows = collect();

        foreach ($this->activities() as $activity) {
            if ($activity->opens_at->isFuture()) {
                continue;
            }

            foreach ($activity->units->whereIn('id', $this->unitIds()) as $unit) {
                $submitted = $this->submissions()->where('activity_id', $activity->id)->where('unit_id', $unit->id);
                $graded = $submitted->whereNotNull('final_score')->count();
                $publishedAt = $unit->pivot->results_published_at;

                $result = match (true) {
                    $publishedAt !== null => 'published',
                    $activity->due_at->isFuture() => 'waiting',
                    $graded < $submitted->count() => 'blocked',
                    default => 'ready',
                };

                $rows->push([
                    'activity_id' => $activity->id,
                    'activity' => $activity->title,
                    'unit_id' => $unit->id,
                    'unit' => $unit->name,
                    'state' => $activity->due_at->isFuture() ? 'Open' : ($publishedAt ? 'Published' : 'Locked'),
                    'submitted' => $submitted->count(),
                    'expected' => $this->units()->firstWhere('id', $unit->id)?->members->count() ?? 0,
                    'graded' => $graded,
                    'result' => $result,
                    'published_at' => $publishedAt ? (string) $publishedAt : null,
                ]);
            }
        }

        return $rows;
    }

    /** Average of the final scores, rounded to one decimal, or null. */
    public static function average(Collection $scores): ?float
    {
        $scores = $scores->filter(fn ($score) => $score !== null);

        return $scores->isEmpty() ? null : round($scores->avg(), 1);
    }

    /** A graded submission's score for one pillar: the grader's, else the AI draft's. */
    public static function pillarScore(ActivitySubmission $submission, string $pillar): ?int
    {
        return $submission->scores[$pillar] ?? $submission->aiPillars()[$pillar] ?? null;
    }

    /** Names of a Unit's staff with this role, e.g. "Rina Villanueva". */
    public static function staffNames(Unit $unit, string $role): string
    {
        return $unit->staff->where('role', $role)->map(fn (GroupMember $member) => $member->user->name)->join(', ');
    }

    public static function requestLabel(GroupJoinRequest $request): string
    {
        return $request->unit ? $request->unit->name : 'Staff';
    }
}
