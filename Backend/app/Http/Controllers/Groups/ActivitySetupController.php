<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\ActivityTemplate;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * What the "New activity" wizard needs (docs/api-activities.md sections 2 and 8): the Units it can be given
 * to, and the saved templates.
 */
class ActivitySetupController extends Controller
{
    /** GET /api/groups/{group}/activity-setup */
    public function show(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $units = $group->units()->where('status', Unit::STATUS_ACTIVE)->withCount('members')->with('staff.user')->get();

        return response()->json([
            'group' => ['id' => $group->id, 'name' => $group->name],
            'units' => $units->map(fn (Unit $unit) => [
                'id' => $unit->id,
                'name' => $unit->name,
                'member_count' => $unit->members_count,
                'coaches' => $unit->staff->where('role', GroupMember::ROLE_COACH)->map(fn ($member) => $member->user->name)->values(),
                'co_hosts' => $unit->staff->where('role', GroupMember::ROLE_CO_HOST)->map(fn ($member) => $member->user->name)->values(),
            ]),
            'templates' => $group->activityTemplates()->get(['id', 'title', 'created_at']),
        ]);
    }

    /** GET /api/groups/{group}/activity-templates/{activityTemplate}: its saved setup. */
    public function template(Group $group, ActivityTemplate $activityTemplate): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json(['id' => $activityTemplate->id, 'title' => $activityTemplate->title, 'setup' => $activityTemplate->setup]);
    }

    /** DELETE /api/groups/{group}/activity-templates/{activityTemplate} */
    public function destroyTemplate(Group $group, ActivityTemplate $activityTemplate): Response
    {
        Gate::authorize('manage', $group);

        $activityTemplate->delete();

        return response()->noContent();
    }
}
