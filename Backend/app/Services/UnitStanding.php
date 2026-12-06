<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Unit;
use Illuminate\Support\Facades\DB;

/**
 * A Unit's activities and its leaderboard (docs/api-units.md section 3).
 * The leaderboard ranks Members by the average of their final scores on activities whose results were
 * published for this Unit (each member's latest attempt). Staff are never ranked.
 */
class UnitStanding
{
    public function __construct(private readonly ActivityProgress $progress) {}

    /** The Unit's activities, newest due date first, with this Unit's numbers. */
    public function activities(Unit $unit): array
    {
        $activities = $unit->activities()->with('units')->orderByDesc('due_at')->get();
        $progress = $this->progress->forActivities($activities);

        return $activities->map(fn (Activity $activity) => [
            'id' => $activity->id,
            'title' => $activity->title,
            'state' => $activity->state(),
            'type' => $activity->typeLabel(),
            'opens_at' => $activity->opens_at->toIso8601String(),
            'due_at' => $activity->due_at->toIso8601String(),
            'results_published' => $activity->pivot->results_published_at !== null,
            ...$progress[$activity->id][$unit->id],
        ])->all();
    }

    /**
     * Each Member's number of submitted activities and published average, keyed by membership id,
     * plus the ranked leaderboard (only Members with at least one published score).
     *
     * @return array{members: array<int, array{done: int, average: ?int}>, leaderboard: array<int, array>}
     */
    public function standings(Unit $unit): array
    {
        $latest = DB::table('activity_submissions')
            ->select('activity_id', 'group_member_id', DB::raw('max(attempt) as attempt'))
            ->where('unit_id', $unit->id)
            ->groupBy('activity_id', 'group_member_id');

        $rows = DB::table('activity_submissions as s')
            ->joinSub($latest, 'latest', function ($join) {
                $join->on('latest.activity_id', '=', 's.activity_id')
                    ->on('latest.group_member_id', '=', 's.group_member_id')
                    ->on('latest.attempt', '=', 's.attempt');
            })
            ->join('activity_unit as au', function ($join) {
                $join->on('au.activity_id', '=', 's.activity_id')->on('au.unit_id', '=', 's.unit_id');
            })
            ->join('activities as a', 'a.id', '=', 's.activity_id')
            ->whereNull('a.cancelled_at')
            ->where('s.unit_id', $unit->id)
            ->groupBy('s.group_member_id')
            ->get([
                's.group_member_id',
                DB::raw('count(*) as done'),
                DB::raw('avg(case when au.results_published_at is not null then s.final_score end) as average'),
                DB::raw('count(case when au.results_published_at is not null then s.final_score end) as graded'),
            ])
            ->keyBy('group_member_id');

        $members = [];
        $ranked = [];

        foreach ($unit->members as $member) {
            $row = $rows->get($member->id);
            $average = isset($row->average) ? (int) round($row->average) : null;
            $members[$member->id] = ['done' => (int) ($row->done ?? 0), 'average' => $average];

            if ($average !== null) {
                $ranked[] = ['member_id' => $member->id, 'name' => $member->user->name, 'average' => $average, 'graded' => (int) $row->graded];
            }
        }

        usort($ranked, fn ($a, $b) => [$b['average'], $a['name']] <=> [$a['average'], $b['name']]);

        foreach ($ranked as $index => &$entry) {
            $entry['rank'] = $index + 1;
        }

        return ['members' => $members, 'leaderboard' => $ranked];
    }

    /**
     * The best final scores in one activity for this Unit (each member's latest attempt),
     * only once its results are published. [{ name, score }]
     */
    public function activityRanking(Unit $unit, int $activityId, ?int $limit = null): array
    {
        return DB::table('activity_submissions as s')
            ->join('group_members as m', 'm.id', '=', 's.group_member_id')
            ->join('users as u', 'u.id', '=', 'm.user_id')
            ->join('activity_unit as au', function ($join) {
                $join->on('au.activity_id', '=', 's.activity_id')->on('au.unit_id', '=', 's.unit_id');
            })
            ->where('s.activity_id', $activityId)
            ->where('s.unit_id', $unit->id)
            ->whereNotNull('au.results_published_at')
            ->whereNotNull('s.final_score')
            ->orderByDesc('s.final_score')
            ->orderBy('u.name')
            ->when($limit, fn ($query) => $query->limit($limit))
            ->get(['m.id as member_id', 'u.name', 's.final_score as score'])
            ->map(fn ($row) => ['member_id' => (int) $row->member_id, 'name' => $row->name, 'score' => (int) $row->score])
            ->all();
    }
}
