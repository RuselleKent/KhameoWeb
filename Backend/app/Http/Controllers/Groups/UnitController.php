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
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * A private group's Units (docs/api-units.md): list, create, open one, rename, close or archive.
 */
class UnitController extends Controller
{
    /** GET /api/groups/{group}/units?status=current|archived */
    public function index(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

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
    public function show(Group $group, Unit $unit, UnitStanding $standing): JsonResponse
    {
        Gate::authorize('manage', $group);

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
        ]);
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
