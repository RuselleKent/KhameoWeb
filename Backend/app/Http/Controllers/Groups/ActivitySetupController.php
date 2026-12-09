<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\ActivityTemplate;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * What the "New activity" wizard needs (docs/api-activities.md sections 2 and 8): the Units it can be given
 * to, and the saved templates.
 */
class ActivitySetupController extends Controller
{
    /**
     * GET /api/groups/{group}/activity-setup: the Primary Host gets every open Unit and the templates;
     * a Co-Host or Coach who may create activities gets their own open Units (no templates).
     */
    public function show(Request $request, Group $group): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());
        abort_if($group->isPublic(), 404);
        $viewer->authorize('create_activities', 'The Primary Host hasn’t let you create activities.');

        $units = $group->units()->where('status', Unit::STATUS_ACTIVE)
            ->when($viewer->unitIds() !== null, fn ($query) => $query->whereKey($viewer->unitIds()))
            ->withCount('members')->with('staff.user')->get();

        return response()->json([
            'group' => ['id' => $group->id, 'name' => $group->name],
            'units' => $units->map(fn (Unit $unit) => [
                'id' => $unit->id,
                'name' => $unit->name,
                'member_count' => $unit->members_count,
                'coaches' => $unit->staff->where('role', GroupMember::ROLE_COACH)->map(fn ($member) => $member->user->name)->values(),
                'co_hosts' => $unit->staff->where('role', GroupMember::ROLE_CO_HOST)->map(fn ($member) => $member->user->name)->values(),
            ]),
            'templates' => $viewer->isPrimaryHost() ? $group->activityTemplates()->get(['id', 'title', 'created_at']) : [],
            'needs_approval' => $viewer->isCoach(),
            'can_save_templates' => $viewer->isPrimaryHost(),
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
