<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\JoinGroupRequest;
use App\Services\GroupMembershipService;
use Illuminate\Http\JsonResponse;

/**
 * "Join a group": look a code up, then ask to join (docs/api-groups.md section 3).
 * The group's own code asks to join as staff; a Unit's code asks to join that Unit as a Member.
 */
class JoinGroupController extends Controller
{
    public function __construct(private readonly GroupMembershipService $memberships) {}

    /** GET /api/groups/lookup?code=: which group the code belongs to. 404 when no open group or Unit has it. */
    public function lookup(JoinGroupRequest $request): JsonResponse
    {
        [$group, $unit] = $this->memberships->findByCode($request->validated('code')) ?? abort(404, 'No group has this code.');

        $group->loadCount(['members' => fn ($members) => $members->active()]);
        $group->load('primaryHostMembership.user');
        $user = $request->user();

        return response()->json([
            'id' => $group->id,
            'name' => $group->name,
            'privacy' => $group->privacy,
            'member_count' => $group->members_count,
            'primary_host' => $group->primaryHostMembership?->user->name,
            'unit' => $unit ? ['id' => $unit->id, 'name' => $unit->name] : null,
            'join_as' => $unit ? 'member' : 'staff',
            'join_mode' => 'approval',
            'logo_url' => null,
            'is_member' => $group->membershipOf($user) !== null,
            'has_pending_request' => $group->joinRequests()->pending()->where('user_id', $user->id)->exists(),
        ]);
    }

    /** POST /api/groups/join { code }: asks to join. Answers { status: 'requested' | 'member', group_id }. */
    public function join(JoinGroupRequest $request): JsonResponse
    {
        [$group, $unit] = $this->memberships->findByCode($request->validated('code')) ?? abort(404, 'No group has this code.');

        if ($group->membershipOf($request->user())) {
            return response()->json(['status' => 'member', 'group_id' => $group->id]);
        }

        $this->memberships->requestToJoin($request->user(), $group, $unit);

        return response()->json(['status' => 'requested', 'group_id' => $group->id], 201);
    }
}