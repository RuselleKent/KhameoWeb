<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Group;
use App\Services\ActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Closing an activity early, cancelling it, and publishing a Unit's results (docs/api-activities.md section 6).
 */
class ActivityStatusController extends Controller
{
    public function __construct(private readonly ActivityService $activities) {}

    /** POST /api/groups/{group}/activities/{activity}/close: only while open. */
    public function close(Request $request, Group $group, Activity $activity): Response
    {
        Gate::authorize('manage', $group);
        abort_unless($activity->state() === Activity::STATE_OPEN, 409, 'Only an open activity can be closed.');

        $this->activities->closeNow($activity, $request->user());

        return response()->noContent();
    }

    /** POST /api/groups/{group}/activities/{activity}/cancel: while scheduled or open. */
    public function cancel(Request $request, Group $group, Activity $activity): Response
    {
        Gate::authorize('manage', $group);
        abort_unless(in_array($activity->state(), [Activity::STATE_SCHEDULED, Activity::STATE_OPEN], true), 409, 'This activity can’t be cancelled anymore.');

        $this->activities->cancel($activity, $request->user());

        return response()->noContent();
    }

    /** POST /api/groups/{group}/activities/{activity}/units/{unitId}/publish: after it locks. */
    public function publish(Request $request, Group $group, Activity $activity, int $unitId): Response
    {
        Gate::authorize('manage', $group);
        abort_unless($activity->units()->whereKey($unitId)->exists(), 404);
        abort_unless($activity->state() === Activity::STATE_LOCKED, 409, 'Results can be published once the activity locks.');

        $missing = $this->activities->ungradedCount($activity, $unitId);
        abort_if($missing > 0, 409, "Results publish once every submission is graded. {$missing} still need a grade.");

        $this->activities->publishResults($activity, $unitId, $request->user());

        return response()->noContent();
    }

    /**
     * POST /api/groups/{group}/activities/publish-ready: publishes every Unit result that's ready
     * (locked, every submission graded). Answers { published: count }.
     */
    public function publishReady(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $count = 0;
        $activities = $group->activities()->active()->live()->where('due_at', '<=', now())->with('units')->get();

        foreach ($activities as $activity) {
            foreach ($activity->units as $unit) {
                if ($unit->pivot->results_published_at === null && $this->activities->ungradedCount($activity, $unit->id) === 0) {
                    $this->activities->publishResults($activity, $unit->id, $request->user());
                    $count++;
                }
            }
        }

        return response()->json(['published' => $count]);
    }
}
