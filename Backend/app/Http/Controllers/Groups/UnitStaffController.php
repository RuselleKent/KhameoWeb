<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\UpdateUnitStaffRequest;
use App\Http\Resources\Groups\UnitDetailResource;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * "Change staff" on a Unit's page (docs/api-units.md section 5): which Co-Hosts and Coaches look after it.
 */
class UnitStaffController extends Controller
{
    /** PUT /api/groups/{group}/units/{unit}/staff { member_ids } */
    public function update(UpdateUnitStaffRequest $request, Group $group, Unit $unit): JsonResponse
    {
        Gate::authorize('manage', $group);

        DB::transaction(function () use ($request, $group, $unit) {
            // Keep the Unit's Members; replace only its staff.
            $members = $unit->people()->where('role', GroupMember::ROLE_MEMBER)->pluck('group_members.id');
            $unit->people()->sync($members->merge($request->validated('member_ids'))->all());

            $group->record($request->user(), GroupEvent::TYPE_MEMBERS, 'Changed staff of', $unit->name, $group->path("units/{$unit->id}"));
        });

        return response()->json(UnitDetailResource::make($unit->load(['members.user', 'staff.user', 'joinRequests.user'])));
    }
}