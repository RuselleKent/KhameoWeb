<?php

namespace App\Http\Controllers;

use App\Http\Resources\GroupResource;
use App\Models\Group;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * The Groups list and one group's header (docs/api-groups.md).
 * Everything is scoped to the signed-in user's own memberships.
 */
class GroupController extends Controller
{
    /** GET /api/groups: every group the user is in, most recently joined first, with their role in each. */
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'groups' => GroupResource::collection($request->user()->groupsWithMyRole()),
        ]);
    }

    /** GET /api/groups/{group}: one group, for the banner and tabs. 404 when the user isn't in it. */
    public function show(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('view', $group);

        $group->loadCount(['members' => fn ($members) => $members->active()]);
        $group->load('primaryHostMembership.user');
        $group->setRelation('myMembership', $group->membershipOf($request->user()));

        return response()->json(GroupResource::make($group));
    }
}