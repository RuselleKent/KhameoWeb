<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\ApproveJoinRequestRequest;
use App\Http\Resources\Groups\JoinRequestResource;
use App\Models\Group;
use App\Models\GroupJoinRequest;
use App\Services\GroupMembershipService;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Approving or declining someone who asked to join (docs/api-groups.md section 5).
 * The Primary Host handles every request. A Co-Host may handle Member requests for their own Units
 * when the Primary Host allows it; staff requests and public-group requests stay with the Primary Host.
 */
class JoinRequestController extends Controller
{
    public function __construct(private readonly GroupMembershipService $memberships) {}

    /** GET /api/groups/{group}/join-requests: a public group's waiting requests (its Primary Host). */
    public function index(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);
        abort_unless($group->isPublic(), 404, 'Private groups show join requests on each Unit and in Members & hosts.');

        return response()->json([
            'invite_link' => $group->inviteLink(),
            'invite_link_active' => $group->invite_link_active,
            'requests' => JoinRequestResource::collection($group->joinRequests()->pending()->with('user')->oldest()->get()),
        ]);
    }

    /** POST /api/groups/{group}/join-requests/{joinRequest}/approve { role?, unit_ids? } */
    public function approve(ApproveJoinRequestRequest $request, Group $group, GroupJoinRequest $joinRequest): JsonResponse
    {
        $this->authorizeDecision($request, $group, $joinRequest);
        $this->ensurePending($joinRequest);

        $membership = $this->memberships->approve(
            $joinRequest,
            $request->user(),
            $request->validated('role'),
            $request->validated('unit_ids', []),
        );

        return response()->json(['member_id' => $membership->id, 'role' => $membership->role]);
    }

    /** POST /api/groups/{group}/join-requests/{joinRequest}/decline */
    public function decline(Request $request, Group $group, GroupJoinRequest $joinRequest): Response
    {
        $this->authorizeDecision($request, $group, $joinRequest);
        $this->ensurePending($joinRequest);

        $this->memberships->decline($joinRequest, request()->user());

        return response()->noContent();
    }

    private function authorizeDecision(Request $request, Group $group, GroupJoinRequest $joinRequest): void
    {
        $viewer = GroupViewer::for($group, $request->user());

        if ($viewer->isPrimaryHost()) {
            return;
        }

        if ($joinRequest->unit_id === null || ! $viewer->seesUnit($joinRequest->unit_id)) {
            Gate::authorize('manage', $group);
        }

        $viewer->authorize('approve_requests', 'The Primary Host hasn’t let Co-Hosts approve join requests.');
    }

    /** Someone else may have handled it already (another tab, or a Co-Host). */
    private function ensurePending(GroupJoinRequest $joinRequest): void
    {
        abort_unless($joinRequest->status === GroupJoinRequest::STATUS_PENDING, 409, 'This request was already handled.');
    }
}
