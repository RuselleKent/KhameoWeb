<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Resources\Groups\JoinRequestResource;
use App\Models\Group;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Members & hosts (docs/api-groups.md section 4): the staff invite link and the staff join requests.
 * Members join with a Unit's code instead; those requests are on each Unit's page.
 */
class StaffInviteController extends Controller
{
    /** GET /api/groups/{group}/staff-invite */
    public function show(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $requests = $group->joinRequests()->pending()->whereNull('unit_id')->with('user')->oldest()->get();

        return response()->json([
            'invite_link' => $group->inviteLink(),
            'invite_code' => $group->invite_code,
            'invite_link_active' => $group->invite_link_active,
            'requests' => JoinRequestResource::collection($requests),
            'units' => $group->units()->get(['id', 'name', 'code', 'status']),
        ]);
    }
}