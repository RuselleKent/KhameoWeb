<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\UpdateGroupAccessRequest;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Services\InviteCodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * History & settings → Access (docs/api-group-settings.md section 3): the group's invite link
 * (the staff link in a private group, the one member link in a public group) and its rules.
 */
class GroupAccessController extends Controller
{
    public function __construct(private readonly InviteCodeService $codes) {}

    /** GET /api/groups/{group}/access */
    public function show(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json($this->access($group));
    }

    /** PATCH /api/groups/{group}/access { rules } */
    public function update(UpdateGroupAccessRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $rules = array_map('boolval', $request->validated('rules'));
        $group->settings = array_merge($group->allSettings(), $rules);
        $group->access_updated_at = now();

        // In a public group, turning off "Admit members" closes the invite link.
        if ($group->isPublic() && array_key_exists('invite_link_admits', $rules)) {
            $group->invite_link_active = $rules['invite_link_admits'];
        }

        $group->save();
        $group->record($request->user(), GroupEvent::TYPE_SETTINGS, 'Changed access settings');

        return response()->json($this->access($group));
    }

    /** POST /api/groups/{group}/staff-link: a new link; the old one stops working. */
    public function replaceLink(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $group->invite_code = $this->codes->generate();
        $group->invite_link_active = true;
        $group->access_updated_at = now();
        $group->save();

        $group->record($request->user(), GroupEvent::TYPE_SETTINGS, 'Replaced the invitation link');

        return response()->json($this->access($group));
    }

    /** PATCH /api/groups/{group}/staff-link { active } */
    public function setLinkActive(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $active = (bool) $request->validate(['active' => ['required', 'boolean']])['active'];

        $group->invite_link_active = $active;
        $group->access_updated_at = now();

        if ($group->isPublic()) {
            $group->settings = array_merge($group->allSettings(), ['invite_link_admits' => $active]);
        }

        $group->save();
        $group->record($request->user(), GroupEvent::TYPE_SETTINGS, $active ? 'Turned the invitation link on' : 'Turned the invitation link off');

        return response()->json($this->access($group));
    }

    private function access(Group $group): array
    {
        return [
            'staff_link' => [
                'url' => $group->inviteLink(),
                'code' => $group->invite_code,
                'active' => $group->invite_link_active,
            ],
            'joining' => 'approval',
            'rules' => $group->allSettings(),
            'updated_at' => $group->access_updated_at?->toIso8601String(),
        ];
    }
}
