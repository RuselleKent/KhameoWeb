<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\JoinGroupRequest;
use App\Models\GroupJoinRequest;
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
            'join_as' => $unit || $group->isPublic() ? 'member' : 'staff',
            'join_mode' => $unit && ! $group->setting('unit_links_need_approval') ? 'open' : 'approval',
            'logo_url' => $group->imageUrl('logo'),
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

        $joinRequest = $this->memberships->requestToJoin($request->user(), $group, $unit, $request->validated('message'));

        $status = $joinRequest->status === GroupJoinRequest::STATUS_APPROVED ? 'member' : 'requested';

        return response()->json(['status' => $status, 'group_id' => $group->id], 201);
    }
}