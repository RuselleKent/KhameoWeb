<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\StoreUnitRequest;
use App\Http\Requests\Groups\UpdateUnitRequest;
use App\Http\Resources\Groups\UnitDetailResource;
use App\Http\Resources\Groups\UnitResource;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\Unit;
use App\Services\UnitStanding;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * A private group's Units (docs/api-units.md): list, create, open one, rename, close or archive.
 * The Primary Host runs every Unit. Co-Hosts and Coaches see the Units they're assigned to (read only,
 * except that a Co-Host may approve join requests when allowed).
 */
class UnitController extends Controller
{
    /** GET /api/groups/{group}/units?status=current|archived */
    public function index(Request $request, Group $group, UnitStanding $standing): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if (! $viewer->isPrimaryHost()) {
            $viewer->require(['cohost', 'coach'], 'Only the group’s staff see its Units.');

            return response()->json(['units' => $this->assignedUnits($viewer, $standing)]);
        }

        $units = $group->units()
            ->when(
                $request->query('status') === Unit::STATUS_ARCHIVED,
                fn ($query) => $query->where('status', Unit::STATUS_ARCHIVED),
                fn ($query) => $query->current(),
            )
            ->withCount(['members', 'joinRequests'])
            ->with('staff.user')
            ->get();

        return response()->json([
            'units' => UnitResource::collection($units),
            'archived_count' => $group->units()->where('status', Unit::STATUS_ARCHIVED)->count(),
        ]);
    }

    /** POST /api/groups/{group}/units { name, description? } */
    public function store(StoreUnitRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $unit = $group->units()->create($request->validated());
        $group->record($request->user(), GroupEvent::TYPE_MEMBERS, 'Created Unit', $unit->name, $group->path("units/{$unit->id}"));

        return response()->json(UnitDetailResource::make($this->loadDetail($unit)), 201);
    }

    /** GET /api/groups/{group}/units/{unit}: the Unit, plus its activities and leaderboard. */
    public function show(Request $request, Group $group, Unit $unit, UnitStanding $standing): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());
        $viewer->require(['host', 'cohost', 'coach'], 'Only the group’s staff open Units.');
        $viewer->requireUnit($unit->id);

        $detail = UnitDetailResource::make($this->loadDetail($unit))->resolve();
        $standings = $standing->standings($unit);

        // Each Member's activities done and published average.
        $detail['members'] = collect($detail['members'])
            ->map(fn (array $member) => [...$member, ...($standings['members'][$member['id']] ?? ['done' => 0, 'average' => null])])
            ->all();

        return response()->json([
            ...$detail,
            'activities' => $standing->activities($unit),
            'leaderboard' => $standings['leaderboard'],
            'can' => [
                'manage' => $viewer->isPrimaryHost(),
                'approve_requests' => $viewer->can('approve_requests'),
            ],
        ]);
    }

    /** A Co-Host's or Coach's Units: numbers, the top three of the latest published results, and Members. */
    private function assignedUnits(GroupViewer $viewer, UnitStanding $standing): array
    {
        $units = $viewer->group->units()->current()->whereKey($viewer->unitIds())
            ->withCount(['members', 'joinRequests'])
            ->with(['staff.user', 'members.user'])
            ->get();

        return $units->map(function (Unit $unit) use ($standing) {
            $activities = collect($standing->activities($unit));
            $started = $activities->whereIn('state', ['open', 'locked', 'published'])->count();
            $standings = $standing->standings($unit);
            $latest = $activities->firstWhere('results_published', true);

            return [
                ...UnitResource::make($unit)->resolve(),
                'open_activities' => $activities->where('state', 'open')->count(),
                'top_three' => $latest ? [
                    'activity' => $latest['title'],
                    'members' => $standing->activityRanking($unit, $latest['id'], 3),
                ] : null,
                'members' => $unit->members->sortBy('user.name')->values()->map(fn ($member) => [
                    'id' => $member->id,
                    'name' => $member->user->name,
                    'joined_at' => $member->joined_at->toIso8601String(),
                    'done' => $standings['members'][$member->id]['done'] ?? 0,
                    'total' => $started,
                    'average' => $standings['members'][$member->id]['average'] ?? null,
                ]),
            ];
        })->all();
    }

    /** PATCH /api/groups/{group}/units/{unit} { name?, description?, status? } */
    public function update(UpdateUnitRequest $request, Group $group, Unit $unit): JsonResponse
    {
        Gate::authorize('manage', $group);

        $unit->fill($request->validated());
        $changes = $unit->getDirty();
        $unit->save();

        if (isset($changes['status'])) {
            $action = match ($unit->status) {
                Unit::STATUS_CLOSED => 'Closed Unit',
                Unit::STATUS_ARCHIVED => 'Archived Unit',
                default => 'Reopened Unit',
            };
            $group->record($request->user(), GroupEvent::TYPE_MEMBERS, $action, $unit->name, $group->path("units/{$unit->id}"));
        } elseif ($changes) {
            $group->record($request->user(), GroupEvent::TYPE_MEMBERS, 'Edited Unit', $unit->name, $group->path("units/{$unit->id}"));
        }

        return response()->json(UnitDetailResource::make($this->loadDetail($unit)));
    }

    private function loadDetail(Unit $unit): Unit
    {
        return $unit->load(['members.user', 'staff.user', 'joinRequests.user']);
    }
}
