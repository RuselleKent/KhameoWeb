<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\UpdateStaffAssignmentsRequest;
use App\Http\Resources\Groups\StaffMemberResource;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * "Staff and Unit assignments" (docs/api-units.md section 6): every Co-Host and Coach, and their Units.
 */
class StaffAssignmentController extends Controller
{
    /** GET /api/groups/{group}/staff */
    public function index(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json($this->payload($group));
    }

    /** PUT /api/groups/{group}/staff { assignments: [{ member_id, unit_ids }] } */
    public function update(UpdateStaffAssignmentsRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        DB::transaction(function () use ($request, $group) {
            foreach ($request->validated('assignments') as $assignment) {
                $group->members()->findOrFail($assignment['member_id'])->units()->sync($assignment['unit_ids']);
            }

            $group->record($request->user(), GroupEvent::TYPE_MEMBERS, 'Updated staff and Unit assignments', null, $group->path('units'));
        });

        return response()->json($this->payload($group));
    }

    private function payload(Group $group): array
    {
        $staff = $group->members()
            ->active()
            ->whereIn('role', GroupMember::STAFF_ROLES)
            ->with(['user', 'units'])
            ->get()
            ->sortBy('user.name')
            ->values();

        return [
            'units' => $group->units()->current()->get(['id', 'name']),
            'staff' => StaffMemberResource::collection($staff),
        ];
    }
}