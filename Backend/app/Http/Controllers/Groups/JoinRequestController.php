<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\ApproveJoinRequestRequest;
use App\Models\Group;
use App\Models\GroupJoinRequest;
use App\Services\GroupMembershipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * The Primary Host approving or declining someone who asked to join (docs/api-groups.md section 5).
 */
class JoinRequestController extends Controller
{
    public function __construct(private readonly GroupMembershipService $memberships) {}

    /** POST /api/groups/{group}/join-requests/{joinRequest}/approve { role?, unit_ids? } */
    public function approve(ApproveJoinRequestRequest $request, Group $group, GroupJoinRequest $joinRequest): JsonResponse
    {
        Gate::authorize('manage', $group);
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
    public function decline(Group $group, GroupJoinRequest $joinRequest): Response
    {
        Gate::authorize('manage', $group);
        $this->ensurePending($joinRequest);

        $this->memberships->decline($joinRequest, request()->user());

        return response()->noContent();
    }

    /** Someone else may have handled it already (another tab, or a Co-Host). */
    private function ensurePending(GroupJoinRequest $joinRequest): void
    {
        abort_unless($joinRequest->status === GroupJoinRequest::STATUS_PENDING, 409, 'This request was already handled.');
    }
}