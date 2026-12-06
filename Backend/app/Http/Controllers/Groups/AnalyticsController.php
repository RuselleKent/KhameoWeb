<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Services\GroupInsights;
use App\Services\PublicGroupInsights;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Analytics (docs/api-overview.md section 3). Private groups: graded scores per Unit, grading progress,
 * weakest factors and staff grading, for the Units the viewer sees (all of them for the Primary Host).
 * Units are compared, never ranked. Public groups have no scores: slots, submissions and reactions.
 */
class AnalyticsController extends Controller
{
    private const PILLARS = ['content', 'delivery', 'structure', 'engagement'];

    /** GET /api/groups/{group}/analytics */
    public function show(Request $request, Group $group): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($group->isPublic()) {
            $viewer->require(['publicHost', 'publicCohost'], 'Analytics are for the group’s hosts.');

            return response()->json((new PublicGroupInsights($viewer))->analytics());
        }

        $viewer->require(['host', 'cohost', 'coach'], 'Analytics are for the group’s staff.');

        $insights = new GroupInsights($viewer);
        $submissions = $insights->submissions();
        $graded = $submissions->whereNotNull('final_score');
        $grading = $insights->grading();
        $closed = $grading->where('result', '!=', 'waiting');
        $recent = $grading->groupBy('activity_id')->take(3)->flatten(1);
        $expected = $recent->sum('expected');

        return response()->json([
            'scope' => $viewer->isPrimaryHost() ? 'group' : 'units',
            'stats' => [
                ['label' => 'Members', 'value' => (string) $insights->units()->sum(fn (Unit $unit) => $unit->members->count()), 'note' => $insights->units()->count().' Units'],
                ['label' => 'Submissions', 'value' => $expected > 0 ? round($recent->sum('submitted') / $expected * 100).'%' : '—', 'note' => 'Last 3 activities'],
                ['label' => 'Grades submitted', 'value' => $closed->sum('graded').' of '.$closed->sum('submitted'), 'note' => $closed->where('result', 'blocked')->count().' results blocked'],
                ['label' => $viewer->isPrimaryHost() ? 'Group average' : 'Your Units’ average', 'value' => (string) (GroupInsights::average($graded->pluck('final_score')) ?? '—'), 'note' => 'Plain average of graded scores'],
            ],
            'units' => $insights->units()->map(fn (Unit $unit) => $this->unitRow($unit, $graded, $grading))->values(),
            'grading' => $grading->values(),
            'factors' => $this->weakestFactors($insights, $graded),
            'staff' => $this->staffGrading($graded, $viewer),
        ]);
    }

    private function unitRow(Unit $unit, $graded, $grading): array
    {
        $mine = $graded->where('unit_id', $unit->id);
        $rows = $grading->where('unit_id', $unit->id)->where('result', '!=', 'waiting');
        $expected = $rows->sum('expected');
        // Unit average = average of its members' averages.
        $memberAverages = $mine->groupBy('group_member_id')->map(fn ($scores) => $scores->avg('final_score'));

        return [
            'id' => $unit->id,
            'name' => $unit->name,
            'members' => $unit->members->count(),
            'coach' => GroupInsights::staffNames($unit, GroupMember::ROLE_COACH) ?: '—',
            'co_host' => GroupInsights::staffNames($unit, GroupMember::ROLE_CO_HOST) ?: '—',
            ...collect(self::PILLARS)->mapWithKeys(fn ($pillar) => [$pillar => GroupInsights::average($mine->map(fn ($submission) => GroupInsights::pillarScore($submission, $pillar)))])->all(),
            'average' => GroupInsights::average($memberAverages->values()),
            'completion' => $expected > 0 ? (int) round($rows->sum('submitted') / $expected * 100) : null,
        ];
    }

    /** The four lowest factors overall, with each Unit's average for them. */
    private function weakestFactors(GroupInsights $insights, $graded): array
    {
        $names = collect($graded->first()?->activity->criteria['pillars'] ?? [])
            ->flatMap(fn ($pillar) => collect($pillar['factors'])->mapWithKeys(fn ($factor) => [$factor['id'] => $factor['name']]));

        $byFactor = [];
        foreach ($graded as $submission) {
            foreach ($submission->analysis['factors'] ?? [] as $factor => $score) {
                $byFactor[$factor][$submission->unit_id][] = $score;
            }
        }

        $rows = collect($byFactor)->map(fn ($units, $factor) => [
            'factor' => $names[$factor] ?? ucfirst($factor),
            'overall' => round(collect($units)->flatten()->avg(), 1),
            'scores' => $insights->units()->map(fn (Unit $unit) => isset($units[$unit->id]) ? (int) round(array_sum($units[$unit->id]) / count($units[$unit->id])) : null)->values(),
        ])->sortBy('overall')->take(4)->values();

        return [
            'units' => $insights->units()->pluck('name')->values(),
            'rows' => $rows,
        ];
    }

    /** Who graded, how many, and how often they changed the AI draft. */
    private function staffGrading($graded, GroupViewer $viewer): array
    {
        $roles = $viewer->group->members()->pluck('role', 'user_id');

        return $graded->whereNotNull('graded_by')->groupBy('graded_by')->map(function ($submissions, $userId) use ($roles, $viewer) {
            $changed = $submissions->filter(fn (ActivitySubmission $submission) => $submission->ai_score !== null && $submission->final_score !== $submission->ai_score)->count();
            $name = (int) $userId === $viewer->user->id ? 'You' : $submissions->first()->grader?->name;

            return [
                'name' => $name.' · '.(GroupMember::ROLE_LABELS[$roles[$userId] ?? ''] ?? 'Former staff'),
                'grades' => $submissions->count(),
                'changed_ai' => (int) round($changed / $submissions->count() * 100),
            ];
        })->sortByDesc('grades')->values()->all();
    }
}
