<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\UpdateWelcomeScreenRequest;
use App\Models\Group;
use App\Models\GroupEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/**
 * History & settings → Welcome screen (docs/api-group-settings.md section 2). The Primary Host writes it;
 * members see it when they open the group, and agree to its rules when it asks them to.
 */
class WelcomeScreenController extends Controller
{
    /** GET /api/groups/{group}/welcome */
    public function show(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json($this->welcome($group));
    }

    /** PUT /api/groups/{group}/welcome */
    public function update(UpdateWelcomeScreenRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $old = $group->welcomeScreen();
        $new = [
            'enabled' => $request->boolean('enabled'),
            'title' => trim((string) $request->input('title')),
            'message' => trim((string) $request->input('message')),
            'rules' => collect($request->input('rules'))->map(fn ($rule) => ['id' => $rule['id'], 'text' => trim($rule['text'])])->values()->all(),
            'mustAgree' => $request->boolean('mustAgree'),
            'reagreeOnChange' => $request->boolean('reagreeOnChange'),
        ];

        $group->welcome = $new;
        $group->welcome_updated_at = now();
        $group->save();

        // Changed rules mean everyone agrees again, when the Primary Host asks for that.
        if ($new['reagreeOnChange'] && $old['rules'] !== $new['rules']) {
            $group->members()->update(['welcome_agreed_at' => null]);
        }

        $group->record($request->user(), GroupEvent::TYPE_SETTINGS, 'Updated the welcome screen');

        return response()->json($this->welcome($group));
    }

    /** POST /api/groups/{group}/welcome/agree: the signed-in member agrees to the rules. */
    public function agree(Request $request, Group $group): Response
    {
        Gate::authorize('view', $group);

        $group->membershipOf($request->user())->forceFill(['welcome_agreed_at' => now()])->save();

        return response()->noContent();
    }

    private function welcome(Group $group): array
    {
        return [
            ...$group->welcomeScreen(),
            'updated_at' => $group->welcome_updated_at?->toIso8601String(),
        ];
    }
}
