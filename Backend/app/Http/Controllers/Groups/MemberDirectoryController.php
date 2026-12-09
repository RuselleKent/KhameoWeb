<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Resources\Groups\JoinRequestResource;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Services\PublicMembers;
use App\Services\UnitStanding;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * The Members tab for everyone except the private group's Primary Host, who has Members & hosts
 * (docs/api-members.md):
 * - Co-Host and Coach of a private group: the Members of their Units, and the Units' join requests.
 * - Public groups: the member list (Primary Host and Co-Host), or the slot holders (Coach) (PublicMembers).
 * Plus the Primary Host's actions on one public-group member.
 */
class MemberDirectoryController extends Controller
{
    /** GET /api/groups/{group}/members */
    public function index(Request $request, Group $group, UnitStanding $standing): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($group->isPublic()) {
            return response()->json((new PublicMembers($viewer))->index($request));
        }

        $viewer->require(['cohost', 'coach'], 'The Primary Host manages people in Members & hosts.');

        $units = $group->units()->current()->whereKey($viewer->unitIds())
            ->with(['members.user', 'joinRequests.user'])
            ->get();

        return response()->json([
            'can_approve' => $viewer->can('approve_requests'),
            'units' => $units->map(function (Unit $unit) use ($standing) {
                $standings = $standing->standings($unit);
                $started = collect($standing->activities($unit))->whereIn('state', ['open', 'locked', 'published'])->count();

                return [
                    'id' => $unit->id,
                    'name' => $unit->name,
                    'code' => $unit->code,
                    'members' => $unit->members->sortBy('user.name')->values()->map(fn (GroupMember $member) => [
                        'id' => $member->id,
                        'name' => $member->user->name,
                        'joined_at' => $member->joined_at->toIso8601String(),
                        'done' => $standings['members'][$member->id]['done'] ?? 0,
                        'total' => $started,
                        'average' => $standings['members'][$member->id]['average'] ?? null,
                    ]),
                    'requests' => JoinRequestResource::collection($unit->joinRequests)->resolve(),
                ];
            }),
        ]);
    }

    /** GET /api/groups/{group}/members/{member}: one public-group member (Primary Host and Co-Host). */
    public function show(Request $request, Group $group, GroupMember $member): JsonResponse
    {
        return response()->json((new PublicMembers(GroupViewer::for($group, $request->user())))->show($member));
    }

    /** PATCH /api/groups/{group}/members/{member} { role } (public-group Primary Host). */
    public function update(Request $request, Group $group, GroupMember $member): JsonResponse
    {
        $role = $request->validate(['role' => ['required', 'in:co_host,coach,member']])['role'];

        return response()->json((new PublicMembers(GroupViewer::for($group, $request->user())))->changeRole($member, $role));
    }

    /** POST /api/groups/{group}/members/{member}/suspend and …/reinstate (public-group Primary Host). */
    public function suspend(Request $request, Group $group, GroupMember $member): JsonResponse
    {
        return response()->json((new PublicMembers(GroupViewer::for($group, $request->user())))->setSuspended($member, true));
    }

    public function reinstate(Request $request, Group $group, GroupMember $member): JsonResponse
    {
        return response()->json((new PublicMembers(GroupViewer::for($group, $request->user())))->setSuspended($member, false));
    }

    /** DELETE /api/groups/{group}/members/{member}: removes them from the group (public-group Primary Host). */
    public function destroy(Request $request, Group $group, GroupMember $member): Response
    {
        (new PublicMembers(GroupViewer::for($group, $request->user())))->remove($member);

        return response()->noContent();
    }
}
