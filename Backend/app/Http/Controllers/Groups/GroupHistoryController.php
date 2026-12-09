<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Models\GroupEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * History & settings → All history, and the menu's summary (docs/api-group-settings.md sections 6–7).
 */
class GroupHistoryController extends Controller
{
    private const PER_PAGE = 12;

    /** GET /api/groups/{group}/history?type=&actor=&days=&page= */
    public function index(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $filters = $request->validate([
            'type' => ['sometimes', Rule::in(['all', GroupEvent::TYPE_MEMBERS, GroupEvent::TYPE_ACTIVITIES, GroupEvent::TYPE_SETTINGS])],
            'actor' => ['sometimes', 'string', 'max:100'],
            'days' => ['sometimes', Rule::in(['7', '30', '90', 'all'])],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $type = $filters['type'] ?? 'all';
        $actor = $filters['actor'] ?? 'anyone';
        $days = $filters['days'] ?? '30';
        $page = (int) ($filters['page'] ?? 1);

        $query = $group->events()
            ->with('actor')
            ->when($type !== 'all', fn ($events) => $events->where('type', $type))
            ->when($days !== 'all', fn ($events) => $events->where('created_at', '>=', now()->subDays((int) $days)))
            ->when($actor === 'System', fn ($events) => $events->whereNull('actor_id'))
            ->when(! in_array($actor, ['anyone', 'System'], true), fn ($events) => $events->whereHas('actor', fn ($users) => $users->where('name', $actor)));

        $total = (clone $query)->count();
        $events = $query->forPage($page, self::PER_PAGE)->get();

        return response()->json([
            'events' => $events->map(fn (GroupEvent $event) => [
                'id' => $event->id,
                'at' => $event->created_at->toIso8601String(),
                'type' => $event->type,
                'text' => $event->action,
                'target' => $event->target_label ? ['label' => $event->target_label, 'url' => $event->target_path] : null,
                'after' => $event->detail ?? '',
                'actor' => $event->actor?->name ?? 'System',
            ]),
            'total' => $total,
            'page' => $page,
            'per_page' => self::PER_PAGE,
            'actors' => $this->actors($group),
        ]);
    }

    /** GET /api/groups/{group}/settings/summary: when each settings page last changed, and the history size. */
    public function summary(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json([
            'profile_updated_at' => $group->profile_updated_at?->toIso8601String(),
            'welcome_updated_at' => $group->welcome_updated_at?->toIso8601String(),
            'access_updated_at' => $group->access_updated_at?->toIso8601String(),
            'history_count' => $group->events()->count(),
        ]);
    }

    /** Everyone who appears in the history, for the "Who" filter. */
    private function actors(Group $group): array
    {
        $names = $group->events()->reorder()->with('actor')->get()
            ->map(fn (GroupEvent $event) => $event->actor?->name ?? 'System')
            ->unique()
            ->sort()
            ->values()
            ->all();

        return $names;
    }
}
