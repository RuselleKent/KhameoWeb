<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Services\GroupMembershipService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * Removing someone from a Unit (docs/api-units.md section 5).
 */
class UnitMemberController extends Controller
{
    public function __construct(private readonly GroupMembershipService $memberships) {}

    /** DELETE /api/groups/{group}/units/{unit}/members/{member} */
    public function destroy(Request $request, Group $group, Unit $unit, GroupMember $member): Response
    {
        Gate::authorize('manage', $group);
        abort_unless($unit->people()->whereKey($member->id)->exists(), 404);
        abort_if($member->role === GroupMember::ROLE_PRIMARY_HOST, 422, 'The Primary Host can’t be removed.');

        $this->memberships->removeFromUnit($member, $unit, $request->user());

        return response()->noContent();
    }
}