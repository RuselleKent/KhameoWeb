<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Announcement;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Services\GroupInsights;
use App\Services\PublicGroupInsights;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * A group's first tab for the people who run it (docs/api-overview.md): the Primary Host's and Co-Host's
 * Overview in a private group, and in a public group. Coaches open their Review or Feedback queue instead,
 * and Members their own pages.
 */
class OverviewController extends Controller
{
    /** GET /api/groups/{group}/overview */
    public function show(Request $request, Group $group): JsonResponse
    {
        $viewer = GroupViewer::for($group, $request->user());

        return response()->json(match ($viewer->view) {
            'host' => $this->host($viewer),
            'cohost' => $this->coHost($viewer),
            'publicHost', 'publicCohost' => (new PublicGroupInsights($viewer))->overview(),
            default => abort(403, 'This Overview is for the group’s hosts.'),
        });
    }

    /** Primary Host of a private group: the group's numbers, what needs attention, and recent changes. */
    private function host(GroupViewer $viewer): array
    {
        $group = $viewer->group;
        $insights = new GroupInsights($viewer);
        $roles = $group->members()->active()->pluck('role');
        $requests = $insights->joinRequests();
        $grading = $insights->grading();
        $approvals = $insights->pendingApprovals();
        $missing = $grading->where('result', '!=', 'waiting')->sum(fn ($row) => max(0, $row['expected'] - $row['submitted']));

        return [
            'stats' => [
                ['label' => 'Overall members', 'value' => $roles->count()],
                ['label' => 'Units', 'value' => $insights->units()->count(), 'highlight' => true],
                ['label' => 'Co-Hosts', 'value' => $roles->filter(fn ($role) => $role === GroupMember::ROLE_CO_HOST)->count()],
                ['label' => 'Coaches', 'value' => $roles->filter(fn ($role) => $role === GroupMember::ROLE_COACH)->count()],
                ['label' => 'Active activities', 'value' => $insights->activities()->filter(fn (Activity $activity) => $activity->state() === Activity::STATE_OPEN)->count()],
            ],
            'attention' => array_values(array_filter([
                $this->item('requests', 'Join requests', $requests->count(), "{$requests->count()} waiting", 'warning', 'Review', $requests->whereNull('unit_id')->isNotEmpty() ? 'members' : 'units'),
                $this->item('evaluations', 'Evaluations pending', $insights->ungraded()->count(), $insights->ungraded()->count().' waiting', 'warning', 'Review', 'activities'),
                $this->item('approvals', 'Coach activities to approve', $approvals->count(), $approvals->count() === 1 ? '1 from '.$approvals->first()->creator?->name : $approvals->count().' waiting', 'danger', 'Review', 'activities'),
                $this->item('missing', 'Missing submissions', $missing, $missing.' after the deadline', 'danger', 'View', 'activities'),
                $this->item('publish', 'Unit results ready to publish', $grading->where('result', 'ready')->count(), $grading->where('result', 'ready')->count().' ready', 'success', 'Publish', 'activities'),
            ])),
            'changes' => $group->events()->with('actor')->limit(6)->get()->map(fn (GroupEvent $event) => [
                'id' => $event->id,
                'text' => trim(($event->actor?->name ?? 'Khameo').' '.lcfirst($event->action).' '.($event->target_label ?? '').($event->detail ?? '')),
                'at' => $event->created_at->toIso8601String(),
            ]),
        ];
    }

    /** Co-Host of a private group: what they may do, their Units' numbers, what needs them, and announcements. */
    private function coHost(GroupViewer $viewer): array
    {
        $group = $viewer->group;
        $insights = new GroupInsights($viewer);
        $units = $insights->units();
        $requests = $insights->joinRequests();
        $approvals = $insights->pendingApprovals();
        $next = $insights->activities()
            ->filter(fn (Activity $activity) => $activity->due_at->isFuture())
            ->sortBy('due_at')
            ->first();
        $unitNames = $units->pluck('name')->join(', ');

        $permissions = [
            ['label' => 'Approve join requests · your Units', 'allowed' => $viewer->can('approve_requests')],
            ['label' => 'Post announcements', 'allowed' => $viewer->can('post_announcements')],
            ['label' => 'Create activities · published right away', 'allowed' => $viewer->can('create_activities')],
            ['label' => 'Approve your Coaches’ activities', 'allowed' => $viewer->can('approve_activities')],
            ['label' => 'View your Units'.($unitNames ? " · {$unitNames}" : ''), 'allowed' => true],
            ['label' => 'View and grade submissions in your Units', 'allowed' => $viewer->can('grade')],
            ['label' => 'Change roles', 'allowed' => false],
            ['label' => 'Create or close Units', 'allowed' => false],
            ['label' => 'Publish results', 'allowed' => false],
            ['label' => 'Group settings', 'allowed' => false],
        ];

        $attention = [];
        if ($requests->isNotEmpty() && $viewer->can('approve_requests')) {
            $attention[] = ['id' => 'requests', 'label' => 'Join requests · '.$requests->map(fn ($request) => $request->unit?->name)->filter()->unique()->join(', '), 'status' => "{$requests->count()} waiting", 'action' => 'Review', 'to' => 'units/'.$requests->first()->unit_id];
        }
        foreach ($approvals as $activity) {
            $attention[] = ['id' => "approval-{$activity->id}", 'label' => "{$activity->title} · from {$activity->creator?->name}", 'status' => 'Waiting for your approval', 'action' => 'Review', 'to' => "activities/{$activity->id}"];
        }
        if ($viewer->can('grade') && $insights->ungraded()->isNotEmpty()) {
            $first = $insights->ungraded()->first();
            $attention[] = ['id' => 'grade', 'label' => "{$insights->ungraded()->count()} submissions need grading", 'status' => "Oldest: {$first->activity->title}", 'action' => 'Evaluate', 'to' => "review/{$first->id}"];
        }

        return [
            'permissions' => $permissions,
            'stats' => [
                ['label' => 'Join requests', 'value' => $requests->count(), 'note' => 'Joined with Unit codes', 'highlight' => true],
                ['label' => 'Coach activities to approve', 'value' => $approvals->count(), 'note' => $approvals->first()?->title ?? 'Nothing waiting'],
                ['label' => 'Due next', 'value' => $next ? $next->due_at->setTimezone(config('khameo.timezone'))->format('M j') : '—', 'note' => $next?->title ?? 'Nothing due'],
                ['label' => 'Your Units', 'value' => $units->sum(fn ($unit) => $unit->members->count()), 'note' => $unitNames ?: 'No Units assigned yet'],
            ],
            'attention' => $attention,
            'announcements' => $group->announcements()->visibleTo($viewer->unitIds())->with(['author', 'units'])->limit(3)->get()->map(fn (Announcement $announcement) => [
                'id' => $announcement->id,
                'author' => $announcement->author_id === $viewer->user->id ? 'You' : ($announcement->author?->name ?? 'Khameo'),
                'audience' => $announcement->units->isEmpty() ? 'All Units' : $announcement->units->pluck('name')->join(', '),
                'body' => $announcement->body,
                'created_at' => $announcement->created_at->toIso8601String(),
            ]),
            'can_post' => $viewer->can('post_announcements'),
        ];
    }

    /** One "Needs your attention" row, or null when there's nothing to do. */
    private function item(string $id, string $label, int $count, string $text, string $tone, string $action, string $to): ?array
    {
        return $count > 0 ? ['id' => $id, 'label' => $label, 'count' => $text, 'tone' => $tone, 'action' => $action, 'to' => $to] : null;
    }
}
