<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A private group's announcements (docs/api-announcements.md). Everyone reads the ones for every Unit and
 * for their own Units. The Primary Host posts to any Unit or all of them; a Co-Host to their own Units when
 * allowed. Members and Coaches only read. Opening the list marks what you see as read ("Seen by").
 */
class AnnouncementController extends Controller
{
    /** @var array<int, string> role by user id, for author lines */
    private ?array $roles = null;

    /** GET /api/groups/{group}/announcements */
    public function index(Request $request, Group $group): JsonResponse
    {
        $viewer = $this->viewer($request, $group);

        $announcements = $group->announcements()
            ->visibleTo($viewer->unitIds())
            ->with(['author', 'units'])
            ->get()
            ->sortByDesc('pinned')
            ->values();

        $this->markRead($announcements, $viewer);

        return response()->json([
            'can_post' => $viewer->can('post_announcements'),
            'audiences' => $viewer->can('post_announcements') ? $this->audiences($viewer) : [],
            'announcements' => $this->present($announcements, $viewer),
        ]);
    }

    /** POST /api/groups/{group}/announcements { body, unit_ids, pinned } */
    public function store(Request $request, Group $group): JsonResponse
    {
        $viewer = $this->viewer($request, $group);
        $viewer->authorize('post_announcements', 'The Primary Host hasn’t let Co-Hosts post announcements.');

        $data = $request->validate([
            'body' => ['required', 'string', 'max:'.Announcement::MAX_LENGTH],
            'unit_ids' => ['present', 'array'],
            'unit_ids.*' => ['integer'],
            'pinned' => ['sometimes', 'boolean'],
        ]);

        $unitIds = array_values(array_unique(array_map('intval', $data['unit_ids'])));
        $this->checkAudience($viewer, $unitIds);

        $announcement = DB::transaction(function () use ($group, $request, $data, $unitIds, $viewer) {
            $announcement = $group->announcements()->create([
                'author_id' => $request->user()->id,
                'body' => trim($data['body']),
                'pinned' => $viewer->isPrimaryHost() && ($data['pinned'] ?? false),
            ]);
            $announcement->units()->sync($unitIds);

            return $announcement;
        });

        $group->record($request->user(), GroupEvent::TYPE_ACTIVITIES, 'Posted an announcement', null, $group->path('announcements'));

        return response()->json($this->present(collect([$announcement->load(['author', 'units'])]), $viewer)[0], 201);
    }

    /** PATCH /api/groups/{group}/announcements/{announcement} { pinned?, locked? } */
    public function update(Request $request, Group $group, Announcement $announcement): JsonResponse
    {
        $viewer = $this->viewer($request, $group);
        $this->authorizeManage($viewer, $announcement);

        $data = $request->validate([
            'pinned' => ['sometimes', 'boolean'],
            'locked' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('locked', $data) && ! $viewer->isPrimaryHost()) {
            abort(403, 'Only the Primary Host can lock announcements.');
        }

        $announcement->fill($data)->save();

        if (array_key_exists('pinned', $data)) {
            $group->record($request->user(), GroupEvent::TYPE_ACTIVITIES, $data['pinned'] ? 'Pinned an announcement' : 'Unpinned an announcement', null, $group->path('announcements'));
        }

        return response()->json($this->present(collect([$announcement->load(['author', 'units'])]), $viewer)[0]);
    }

    /** DELETE /api/groups/{group}/announcements/{announcement} */
    public function destroy(Request $request, Group $group, Announcement $announcement): Response
    {
        $viewer = $this->viewer($request, $group);
        $this->authorizeManage($viewer, $announcement);

        $announcement->delete();
        $group->record($request->user(), GroupEvent::TYPE_ACTIVITIES, 'Removed an announcement', null, $group->path('announcements'));

        return response()->noContent();
    }

    /** Announcements are a private-group tab. */
    private function viewer(Request $request, Group $group): GroupViewer
    {
        $viewer = GroupViewer::for($group, $request->user());
        abort_if($group->isPublic(), 404, 'Public groups use the Feed instead of announcements.');

        return $viewer;
    }

    /** The Primary Host manages every announcement; a Co-Host their own, unless it's locked. */
    private function authorizeManage(GroupViewer $viewer, Announcement $announcement): void
    {
        if ($viewer->isPrimaryHost()) {
            return;
        }

        abort_unless($viewer->can('post_announcements') && $announcement->author_id === $viewer->user->id, 403, 'You can only change your own announcements.');
        abort_if($announcement->locked, 403, 'The Primary Host locked this announcement.');
    }

    /** A Co-Host posts to one or more of their own Units; only the Primary Host posts to every Unit (none picked). */
    private function checkAudience(GroupViewer $viewer, array $unitIds): void
    {
        $groupUnits = $viewer->group->units()->pluck('id')->all();

        if (array_diff($unitIds, $groupUnits) || (! $viewer->isPrimaryHost() && ($unitIds === [] || array_diff($unitIds, $viewer->unitIds())))) {
            throw ValidationException::withMessages(['unit_ids' => 'Pick one of your Units.']);
        }
    }

    /** Where this person can post: [{ unit_ids, label }]. */
    private function audiences(GroupViewer $viewer): array
    {
        $units = $viewer->group->units()->current()
            ->when(! $viewer->isPrimaryHost(), fn ($query) => $query->whereKey($viewer->unitIds()))
            ->get(['id', 'name']);

        $each = $units->map(fn (Unit $unit) => ['unit_ids' => [$unit->id], 'label' => $unit->name])->all();

        if ($viewer->isPrimaryHost()) {
            return [['unit_ids' => [], 'label' => 'All Units'], ...$each];
        }

        return count($each) > 1 ? [...$each, ['unit_ids' => $units->pluck('id')->all(), 'label' => 'All your Units']] : $each;
    }

    /** Members see the list, so everything shown counts as read. */
    private function markRead(Collection $announcements, GroupViewer $viewer): void
    {
        if ($announcements->isEmpty()) {
            return;
        }

        DB::table('announcement_reads')->insertOrIgnore($announcements->map(fn (Announcement $announcement) => [
            'announcement_id' => $announcement->id,
            'user_id' => $viewer->user->id,
            'read_at' => now(),
        ])->all());
    }

    private function present(Collection $announcements, GroupViewer $viewer): array
    {
        $audience = $this->audienceSizes($viewer->group, $announcements);

        return $announcements->map(fn (Announcement $announcement) => [
            'id' => $announcement->id,
            'author' => [
                'name' => $announcement->author?->name ?? 'Khameo',
                'role' => $this->roleOf($viewer->group, $announcement->author_id),
            ],
            'mine' => $announcement->author_id === $viewer->user->id,
            'audience' => $announcement->units->isEmpty() ? 'All Units' : $announcement->units->pluck('name')->join(', '),
            'unit_ids' => $announcement->units->pluck('id')->all(),
            'body' => $announcement->body,
            'pinned' => $announcement->pinned,
            'locked' => $announcement->locked,
            'created_at' => $announcement->created_at->toIso8601String(),
            'seen' => $audience[$announcement->id]['seen'],
            'total' => $audience[$announcement->id]['total'],
            'can_manage' => $viewer->isPrimaryHost() || ($announcement->author_id === $viewer->user->id && ! $announcement->locked && $viewer->can('post_announcements')),
        ])->all();
    }

    /** How many Members each announcement is for, and how many of them have seen it. */
    private function audienceSizes(Group $group, Collection $announcements): array
    {
        $members = DB::table('unit_members')
            ->join('group_members', 'group_members.id', '=', 'unit_members.group_member_id')
            ->join('units', 'units.id', '=', 'unit_members.unit_id')
            ->where('units.group_id', $group->id)
            ->where('group_members.role', GroupMember::ROLE_MEMBER)
            ->where('group_members.status', GroupMember::STATUS_ACTIVE)
            ->get(['unit_members.unit_id', 'group_members.user_id']);

        $reads = DB::table('announcement_reads')->whereIn('announcement_id', $announcements->pluck('id'))->get()->groupBy('announcement_id');

        return $announcements->mapWithKeys(function (Announcement $announcement) use ($members, $reads) {
            $unitIds = $announcement->units->pluck('id');
            $audience = ($unitIds->isEmpty() ? $members : $members->whereIn('unit_id', $unitIds))->pluck('user_id')->unique();
            $readers = ($reads->get($announcement->id) ?? collect())->pluck('user_id');

            return [$announcement->id => ['total' => $audience->count(), 'seen' => $audience->intersect($readers)->count()]];
        })->all();
    }

    /** "Primary Host", "Co-Host"… for the author line. */
    private function roleOf(Group $group, ?int $userId): ?string
    {
        $this->roles ??= $group->members()->pluck('role', 'user_id')->all();

        return isset($this->roles[$userId]) ? GroupMember::ROLE_LABELS[$this->roles[$userId]] : null;
    }
}
