<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\GroupMember;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * How far each activity is, per Unit (docs/api-activities.md): how many Members it's for, how many
 * submitted, how many have a final score, and their average. Worked out in two queries for a whole list.
 */
class ActivityProgress
{
    /**
     * Returns [activity id => [unit id => [expected, submitted, finalized, average]]].
     *
     * @param  Collection<int, Activity>  $activities  with `units` loaded
     */
    public function forActivities(Collection $activities): array
    {
        if ($activities->isEmpty()) {
            return [];
        }

        $unitIds = $activities->flatMap(fn (Activity $activity) => $activity->units->pluck('id'))->unique()->values();

        // Active Members per Unit.
        $expected = DB::table('unit_members')
            ->join('group_members', 'group_members.id', '=', 'unit_members.group_member_id')
            ->whereIn('unit_members.unit_id', $unitIds)
            ->where('group_members.role', GroupMember::ROLE_MEMBER)
            ->where('group_members.status', GroupMember::STATUS_ACTIVE)
            ->groupBy('unit_members.unit_id')
            ->pluck(DB::raw('count(*)'), 'unit_members.unit_id');

        // Each member's latest attempt counts.
        $latest = DB::table('activity_submissions')
            ->select('activity_id', 'unit_id', 'group_member_id', DB::raw('max(attempt) as attempt'))
            ->whereIn('activity_id', $activities->pluck('id'))
            ->groupBy('activity_id', 'unit_id', 'group_member_id');

        $rows = DB::table('activity_submissions as s')
            ->joinSub($latest, 'latest', function ($join) {
                $join->on('latest.activity_id', '=', 's.activity_id')
                    ->on('latest.group_member_id', '=', 's.group_member_id')
                    ->on('latest.attempt', '=', 's.attempt');
            })
            ->groupBy('s.activity_id', 's.unit_id')
            ->get([
                's.activity_id',
                's.unit_id',
                DB::raw('count(*) as submitted'),
                DB::raw('count(s.final_score) as finalized'),
                DB::raw('avg(s.final_score) as average'),
            ])
            ->keyBy(fn ($row) => "{$row->activity_id}:{$row->unit_id}");

        $progress = [];

        foreach ($activities as $activity) {
            foreach ($activity->units as $unit) {
                $row = $rows->get("{$activity->id}:{$unit->id}");

                $progress[$activity->id][$unit->id] = [
                    'expected' => (int) ($expected[$unit->id] ?? 0),
                    'submitted' => (int) ($row->submitted ?? 0),
                    'finalized' => (int) ($row->finalized ?? 0),
                    'average' => isset($row->average) ? (int) round($row->average) : null,
                ];
            }
        }

        return $progress;
    }

    /**
     * Adds up one activity's Units: [expected, submitted, finalized, average].
     *
     * @param  array<int, array{expected: int, submitted: int, finalized: int, average: ?int}>  $units
     */
    public static function totals(array $units): array
    {
        $expected = array_sum(array_column($units, 'expected'));
        $submitted = array_sum(array_column($units, 'submitted'));
        $finalized = array_sum(array_column($units, 'finalized'));

        // Weighted by how many finalized scores each Unit has.
        $scored = array_filter($units, fn ($unit) => $unit['average'] !== null);
        $average = $finalized > 0
            ? (int) round(array_sum(array_map(fn ($unit) => $unit['average'] * $unit['finalized'], $scored)) / $finalized)
            : null;

        return compact('expected', 'submitted', 'finalized', 'average');
    }
}
