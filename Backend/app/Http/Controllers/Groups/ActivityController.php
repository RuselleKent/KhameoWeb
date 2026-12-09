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
use App\Services\MemberUnitView;
use App\Services\PublicActivityBoard;
use App\Services\UnitStanding;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * The Activities tab (docs/api-activities.md): list, create, open one, edit before it opens, and approve.
 * Each role sees its own version:
 * - Primary Host: every activity and Unit.
 * - Co-Host and Coach: activities for their Units (a Coach's new activities wait for approval).
 * - Member of a private group: their Unit's activities with their own status (MemberUnitView).
 * - Public groups: activities with slots (PublicActivityBoard).
 */
class ActivityController extends Controller
{
    public function __construct(
        private readonly ActivityService $activities,
        private readonly ActivityProgress $progress,
        private readonly UnitStanding $standing,
    ) {}

    /** GET /api/groups/{group}/activities */
    public function index(Request $request, Group $group): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($group->isPublic()) {
            return response()->json((new PublicActivityBoard($viewer))->index());
        }

        if ($viewer->isMember()) {
            $view = new MemberUnitView($viewer, $this->standing);

            return response()->json([
                'unit' => $view->unit()->only(['id', 'name']),
                'activities' => $view->activities()->map(fn (Activity $activity) => $view->card($activity))->values(),
            ]);
        }

        $unitIds = $viewer->unitIds();
        $activities = $group->activities()
            ->with(['units', 'creator'])
            ->when($unitIds !== null, fn ($query) => $query->where(function ($query) use ($unitIds, $viewer) {
                $query->whereHas('units', fn ($units) => $units->whereIn('units.id', $unitIds))
                    ->orWhere('created_by', $viewer->user->id);
            }))
            // Other Coaches don't see a Coach's draft or one that was sent back.
            ->when(! $viewer->isHosting(), fn ($query) => $query->where(function ($query) use ($viewer) {
                $query->whereNotIn('approval', [Activity::APPROVAL_DRAFT, Activity::APPROVAL_CHANGES_REQUESTED])
                    ->orWhere('created_by', $viewer->user->id);
            }))
            ->get();

        $progress = $this->scopedProgress($activities, $unitIds);

        return response()->json([
            'units' => $this->unitSummaries($group, $activities, $progress, $unitIds),
            'activities' => $activities->map(fn (Activity $activity) => new ActivityCardResource($activity, $progress[$activity->id] ?? [])),
        ]);
    }

    /** POST /api/groups/{group}/activities */
    public function store(SaveActivityRequest $request, Group $group): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($group->isPublic()) {
            return response()->json((new PublicActivityBoard($viewer))->store($request->validated()), 201);
        }

        $viewer->authorize('create_activities', 'The Primary Host hasn’t let you create activities.');
        $this->checkUnits($viewer, $request->validated('unit_ids'));

        $data = $request->validated();
        if (! $viewer->isPrimaryHost()) {
            $data['save_as_template'] = false;
        }

        $approval = $viewer->isCoach() ? Activity::APPROVAL_PENDING : Activity::APPROVAL_APPROVED;
        $activity = $this->activities->create($group, $request->user(), $data, $approval);

        return response()->json(['id' => $activity->id, 'state' => $activity->state()], 201);
    }

    /** GET /api/groups/{group}/activities/{activity} */
    public function show(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($group->isPublic()) {
            return response()->json((new PublicActivityBoard($viewer))->show($activity));
        }

        if ($viewer->isMember()) {
            $activity->load('units');

            return response()->json((new MemberUnitView($viewer, $this->standing))->activity($activity));
        }

        $activity->load(['units.members.user', 'material', 'submissions', 'creator', 'reviewer']);
        $this->authorizeStaffView($viewer, $activity);

        if ($viewer->unitIds() !== null) {
            $activity->setRelation('units', $activity->units->whereIn('id', $viewer->unitIds())->values());
        }

        $progress = $this->progress->forActivities(collect([$activity]))[$activity->id] ?? [];

        return response()->json([
            ...(new ActivityDetailResource($activity, $progress))->resolve($request),
            'approval' => $activity->approval,
            'review_note' => $activity->review_note,
            'reviewed_by' => $activity->reviewer?->name,
            'created_by' => $activity->creator?->name,
            'mine' => $activity->created_by === $viewer->user->id,
            'can' => [
                'edit' => $activity->isEditable() && ($viewer->isPrimaryHost() || $activity->created_by === $viewer->user->id),
                'manage' => $viewer->isPrimaryHost(),
                'approve' => $activity->approval === Activity::APPROVAL_PENDING && $this->canApprove($viewer, $activity),
                'grade' => $viewer->can('grade'),
            ],
        ]);
    }

    /** PUT /api/groups/{group}/activities/{activity}: only while it's scheduled, a draft, or waiting for approval. */
    public function update(SaveActivityRequest $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($group->isPublic()) {
            return response()->json((new PublicActivityBoard($viewer))->update($activity, $request->validated()));
        }

        abort_unless($viewer->isPrimaryHost() || $activity->created_by === $viewer->user->id, 403, 'Only the Primary Host or whoever created it can edit this activity.');
        abort_unless($activity->isEditable(), 409, 'This activity has already opened, so it can’t be edited.');
        $this->checkUnits($viewer, $request->validated('unit_ids'));

        $data = $request->validated();
        if (! $viewer->isPrimaryHost()) {
            $data['save_as_template'] = false;
        }

        // A Coach's edit (of a draft or of one sent back) goes to the Hosts again.
        $approval = $viewer->isCoach() ? Activity::APPROVAL_PENDING : null;
        $this->activities->update($activity, $request->user(), $data, $approval);

        return response()->json(['id' => $activity->id, 'state' => $activity->fresh()->state()]);
    }

    /** POST /api/groups/{group}/activities/{activity}/approve { note? }: a Host approves or publishes a Coach's activity. */
    public function approve(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());
        $note = $request->validate(['note' => ['nullable', 'string', 'max:500']])['note'] ?? null;

        if ($group->isPublic()) {
            return response()->json((new PublicActivityBoard($viewer))->publish($activity, $note));
        }

        abort_unless($activity->approval === Activity::APPROVAL_PENDING, 409, 'This activity isn’t waiting for approval.');
        abort_unless($this->canApprove($viewer, $activity), 403, 'Only the Primary Host or a Co-Host of its Units can approve it.');

        $this->activities->approve($activity, $request->user(), $note);

        return response()->json(['id' => $activity->id, 'state' => $activity->fresh()->state()]);
    }

    /** POST /api/groups/{group}/activities/{activity}/request-changes { note } */
    public function requestChanges(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());
        $note = $request->validate(['note' => ['required', 'string', 'max:500']], ['note.required' => 'Tell the Coach what to change.'])['note'];

        abort_unless($activity->approval === Activity::APPROVAL_PENDING, 409, 'This activity isn’t waiting for review.');
        $allowed = $group->isPublic() ? $viewer->isPrimaryHost() || $viewer->can('publish_activities') : $this->canApprove($viewer, $activity);
        abort_unless($allowed, 403, 'Only a Host can send it back.');

        $this->activities->requestChanges($activity, $request->user(), $note);

        return response()->json(['id' => $activity->id, 'state' => $activity->fresh()->state()]);
    }

    /** The Primary Host, or a Co-Host assigned to every Unit of the activity. */
    private function canApprove(GroupViewer $viewer, Activity $activity): bool
    {
        if ($viewer->isPrimaryHost()) {
            return true;
        }

        return $viewer->can('approve_activities')
            && $activity->units->isNotEmpty()
            && $activity->units->every(fn (Unit $unit) => $viewer->seesUnit($unit->id));
    }

    /** Staff see an activity that's for one of their Units, or that they wrote. */
    private function authorizeStaffView(GroupViewer $viewer, Activity $activity): void
    {
        if ($viewer->isPrimaryHost() || $activity->created_by === $viewer->user->id) {
            return;
        }

        abort_unless($activity->units->contains(fn (Unit $unit) => $viewer->seesUnit($unit->id)), 404);
    }

    /** Co-Hosts and Coaches only give activities to their own Units. */
    private function checkUnits(GroupViewer $viewer, array $unitIds): void
    {
        if ($viewer->isPrimaryHost()) {
            return;
        }

        if (array_diff($unitIds, $viewer->unitIds())) {
            throw ValidationException::withMessages(['unit_ids' => 'Pick only Units you’re assigned to.']);
        }
    }

    /** Progress per Unit, only for the Units in view. */
    private function scopedProgress(Collection $activities, ?array $unitIds): array
    {
        $progress = $this->progress->forActivities($activities);

        if ($unitIds === null) {
            return $progress;
        }

        return array_map(fn ($units) => array_intersect_key($units, array_flip($unitIds)), $progress);
    }

    /**
     * The Unit cards above the list: members, coaches, open activities and completion
     * (submitted ÷ expected, over activities that have opened and weren't cancelled).
     */
    private function unitSummaries(Group $group, Collection $activities, array $progress, ?array $unitIds): array
    {
        $units = $group->units()->current()
            ->when($unitIds !== null, fn ($query) => $query->whereKey($unitIds))
            ->withCount('members')->with('staff.user')->get();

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
