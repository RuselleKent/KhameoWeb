<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\SaveActivityRequest;
use App\Http\Resources\Groups\ActivityCardResource;
use App\Http\Resources\Groups\ActivityDetailResource;
use App\Models\Activity;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Services\ActivityProgress;
use App\Services\ActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * The Primary Host's Activities tab (docs/api-activities.md): list, create, open one, edit before it opens.
 */
class ActivityController extends Controller
{
    public function __construct(
        private readonly ActivityService $activities,
        private readonly ActivityProgress $progress,
    ) {}

    /** GET /api/groups/{group}/activities: progress per Unit, then every activity. */
    public function index(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $activities = $group->activities()->with('units')->get();
        $progress = $this->progress->forActivities($activities);

        return response()->json([
            'units' => $this->unitSummaries($group, $activities, $progress),
            'activities' => $activities->map(fn (Activity $activity) => new ActivityCardResource($activity, $progress[$activity->id] ?? [])),
        ]);
    }

    /** POST /api/groups/{group}/activities */
    public function store(SaveActivityRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $activity = $this->activities->create($group, $request->user(), $request->validated());

        return response()->json(['id' => $activity->id, 'state' => $activity->state()], 201);
    }

    /** GET /api/groups/{group}/activities/{activity} */
    public function show(Group $group, Activity $activity): JsonResponse
    {
        Gate::authorize('manage', $group);

        $activity->load(['units.members.user', 'material', 'submissions']);

        return response()->json(new ActivityDetailResource($activity, $this->progress->forActivities(collect([$activity]))[$activity->id] ?? []));
    }

    /** PUT /api/groups/{group}/activities/{activity}: only while it's still scheduled. */
    public function update(SaveActivityRequest $request, Group $group, Activity $activity): JsonResponse
    {
        Gate::authorize('manage', $group);
        abort_unless($activity->isEditable(), 409, 'This activity has already opened, so it can’t be edited.');

        $this->activities->update($activity, $request->user(), $request->validated());

        return response()->json(['id' => $activity->id, 'state' => $activity->state()]);
    }

    /**
     * The Unit cards above the list: members, coaches, open activities and completion
     * (submitted ÷ expected, over activities that have opened and weren't cancelled).
     */
    private function unitSummaries(Group $group, $activities, array $progress): array
    {
        $units = $group->units()->current()->withCount('members')->with('staff.user')->get();

        return $units->map(function (Unit $unit) use ($activities, $progress) {
            $started = $activities->filter(fn (Activity $activity) => in_array($activity->state(), [Activity::STATE_OPEN, Activity::STATE_LOCKED, Activity::STATE_PUBLISHED], true)
                && isset($progress[$activity->id][$unit->id]));

            $expected = $started->sum(fn (Activity $activity) => $progress[$activity->id][$unit->id]['expected']);
            $submitted = $started->sum(fn (Activity $activity) => $progress[$activity->id][$unit->id]['submitted']);

            return [
                'id' => $unit->id,
                'name' => $unit->name,
                'code' => $unit->code,
                'status' => $unit->status,
                'member_count' => $unit->members_count,
                'coaches' => $unit->staff->where('role', GroupMember::ROLE_COACH)->map(fn ($member) => $member->user->name)->values(),
                'open_activities' => $activities->filter(fn (Activity $activity) => $activity->state() === Activity::STATE_OPEN && isset($progress[$activity->id][$unit->id]))->count(),
                'completion' => $expected > 0 ? (int) round($submitted / $expected * 100) : null,
            ];
        })->all();
    }
}
