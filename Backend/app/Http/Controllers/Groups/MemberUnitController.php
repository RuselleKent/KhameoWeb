<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Services\MemberUnitView;
use App\Services\UnitStanding;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * A private-group Member's own pages (docs/api-member-unit.md): their Unit's Overview and activities,
 * the Unit leaderboard, and "My progress". Recording a take is the Brain's (docs/api-brain.md).
 */
class MemberUnitController extends Controller
{
    /** GET /api/groups/{group}/my-unit */
    public function overview(Request $request, Group $group, UnitStanding $standing): JsonResponse
    {
        return response()->json($this->view($request, $group, $standing)->overview());
    }

    /** GET /api/groups/{group}/leaderboard */
    public function leaderboard(Request $request, Group $group, UnitStanding $standing): JsonResponse
    {
        $view = $this->view($request, $group, $standing);

        return response()->json(['unit' => $view->unit()->name, 'boards' => $view->leaderboards()]);
    }

    /** GET /api/groups/{group}/my-progress */
    public function progress(Request $request, Group $group, UnitStanding $standing): JsonResponse
    {
        return response()->json($this->view($request, $group, $standing)->progress());
    }

    private function view(Request $request, Group $group, UnitStanding $standing): MemberUnitView
    {
        $viewer = GroupViewer::for($group, $request->user());
        $viewer->require(['unitMember'], 'These pages are for Members of a private group.');

        return new MemberUnitView($viewer, $standing);
    }
}
