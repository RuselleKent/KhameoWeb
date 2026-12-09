<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\GroupMember;
use App\Support\GroupViewer;
use Illuminate\Support\Collection;

/**
 * A public group's Overview and Analytics for its Primary Host and Co-Hosts (docs/api-overview.md section 4).
 * Public groups have no scores: these count slots, submissions, claps and Coach feedback.
 */
class PublicGroupInsights
{
    private ?Collection $activities = null;

    public function __construct(private readonly GroupViewer $viewer) {}

    /** Every activity that isn't a Coach's unfinished draft, newest due date first. */
    public function activities(): Collection
    {
        return $this->activities ??= $this->viewer->group->activities()->active()
            ->where('approval', '!=', Activity::APPROVAL_DRAFT)
            ->with(['slots.member.user', 'submissions.clappers', 'creator'])
            ->get();
    }

    public function overview(): array
    {
        $group = $this->viewer->group;
        $members = $group->members()->active()->get();
        $requests = $group->joinRequests()->pending()->count();
        $open = $this->activities()->filter(fn (Activity $activity) => $activity->state() === Activity::STATE_OPEN);
        $pending = $this->activities()->where('approval', Activity::APPROVAL_PENDING);
        $busiest = $open->sortByDesc(fn (Activity $activity) => $activity->slots->count())->first();
        $canPublish = $this->viewer->isPrimaryHost() || $this->viewer->can('publish_activities');
        $canSlots = $this->viewer->isPrimaryHost() || $this->viewer->can('manage_slots');

        $attention = [];
        foreach ($pending as $activity) {
            if ($canPublish) {
                $attention[] = ['id' => "review-{$activity->id}", 'label' => "{$activity->title} · from your Coach", 'status' => $activity->slot_count.' slots · due '.$this->day($activity->due_at), 'action' => 'Review and publish', 'to' => "activities/{$activity->id}/review"];
            }
        }
        foreach ($open as $activity) {
            $waiting = $activity->slots->whereNull('slot_number')->count();
            $empty = $activity->slots->whereNotNull('slot_number')->where('attempts_used', 0)
                ->reject(fn ($slot) => $activity->submissions->contains('group_member_id', $slot->group_member_id))->count();
            if ($canSlots && ($waiting > 0 || $empty > 0)) {
                $attention[] = ['id' => "slots-{$activity->id}", 'label' => "{$activity->title} · slot board", 'status' => $activity->slots->whereNotNull('slot_number')->count()." of {$activity->slot_count}".($waiting ? " · {$waiting} waiting" : '').($empty ? " · {$empty} no attempt" : ''), 'action' => 'Open slot board', 'to' => "activities/{$activity->id}/slots"];
            }
        }
        foreach ($this->activities()->filter(fn (Activity $activity) => $activity->state() === Activity::STATE_LOCKED) as $activity) {
            if ($canPublish) {
                $attention[] = ['id' => "feed-{$activity->id}", 'label' => "{$activity->title} · ready for the Feed", 'status' => $activity->submissions->unique('group_member_id')->count().' submissions', 'action' => 'Post to Feed', 'to' => "activities/{$activity->id}/slots"];
            }
        }
        if ($requests > 0 && $this->viewer->isPrimaryHost()) {
            $attention[] = ['id' => 'requests', 'label' => 'Join requests', 'status' => "{$requests} waiting", 'action' => 'Review requests', 'to' => 'members/requests'];
        }

        $stats = $this->viewer->isPrimaryHost()
            ? [
                ['label' => 'Members', 'value' => $members->count(), 'note' => '+'.$members->filter(fn ($member) => $member->joined_at->gt(now()->subWeek()))->count().' this week'],
                ['label' => 'Join requests', 'value' => $requests, 'note' => 'Waiting for approval', 'highlight' => true],
                $busiest ? ['label' => $busiest->title, 'value' => $busiest->slots->whereNotNull('slot_number')->count()." of {$busiest->slot_count}", 'note' => $busiest->slots->whereNull('slot_number')->count().' on waitlist'] : ['label' => 'Open activities', 'value' => 0, 'note' => 'Nothing open'],
                ['label' => 'To publish', 'value' => $pending->count(), 'note' => 'From your Coach', 'highlight' => true],
            ]
            : [
                ['label' => 'Ready for the Feed', 'value' => $this->activities()->filter(fn (Activity $activity) => $activity->state() === Activity::STATE_LOCKED)->count(), 'note' => 'Closed activities', 'highlight' => true],
                $busiest ? ['label' => $busiest->title, 'value' => $busiest->slots->whereNotNull('slot_number')->count()." of {$busiest->slot_count}", 'note' => $busiest->slots->whereNull('slot_number')->count().' on waitlist'] : ['label' => 'Open activities', 'value' => 0, 'note' => 'Nothing open'],
                ['label' => 'To publish', 'value' => $pending->count(), 'note' => 'From your Coach'],
            ];

        return [
            'stats' => $stats,
            'attention' => $attention,
            'permissions' => [
                ['label' => 'Manage slots and waitlist', 'allowed' => $canSlots, 'highlight' => true],
                ['label' => 'Publish Coach Questions', 'allowed' => $canPublish, 'highlight' => true],
                ['label' => 'React to submissions', 'allowed' => true],
                ['label' => 'Admit members', 'allowed' => $this->viewer->isPrimaryHost()],
                ['label' => 'Change roles', 'allowed' => $this->viewer->isPrimaryHost()],
                ['label' => 'Group settings', 'allowed' => $this->viewer->isPrimaryHost()],
            ],
            'team' => $members->whereIn('role', [GroupMember::ROLE_CO_HOST, GroupMember::ROLE_COACH])->load('user')->map(fn ($member) => [
                'name' => $member->user->name,
                'role' => GroupMember::ROLE_LABELS[$member->role],
            ])->values(),
            'activities' => $this->activities()->take(4)->map(fn (Activity $activity) => [
                'id' => $activity->id,
                'title' => $activity->title,
                'state' => $activity->state(),
                'due_at' => $activity->due_at->toIso8601String(),
                'taken' => $activity->slots->whereNotNull('slot_number')->count(),
                'slot_count' => $activity->slot_count,
            ])->values(),
        ];
    }

    public function analytics(): array
    {
        $group = $this->viewer->group;
        $members = $group->members()->active()->count();
        $live = $this->activities()->filter(fn (Activity $activity) => $activity->isLive());
        $recent = $live->take(4);
        $monthAgo = now()->subDays(30);
        $activeMembers = $live->flatMap->slots->filter(fn ($slot) => $slot->joined_at->gt($monthAgo))->pluck('group_member_id')->unique()->count();
        $slotTotal = $recent->sum('slot_count');
        $slotFilled = $recent->sum(fn (Activity $activity) => $activity->slots->whereNotNull('slot_number')->count());
        $submissions = $live->flatMap(fn (Activity $activity) => $activity->submissions->unique('group_member_id'));
        $waitlist = $live->filter(fn (Activity $activity) => $activity->state() === Activity::STATE_OPEN)->sum(fn (Activity $activity) => $activity->slots->whereNull('slot_number')->count());

        return [
            'stats' => [
                ['label' => 'Active members', 'value' => "{$activeMembers} of {$members}", 'note' => 'Took a slot this month'],
                ['label' => 'Slots filled', 'value' => $slotTotal ? round($slotFilled / $slotTotal * 100).'%' : '—', 'note' => 'Last 4 activities'],
                ['label' => 'Coach feedback given', 'value' => $submissions->count() ? round($submissions->whereNotNull('feedback_at')->count() / $submissions->count() * 100).'%' : '—', 'note' => 'Of submissions'],
                ['label' => 'Waitlist', 'value' => $waitlist, 'note' => 'On open activities'],
            ],
            'activities' => $live->map(function (Activity $activity) {
                $submitted = $activity->submissions->unique('group_member_id');

                return [
                    'id' => $activity->id,
                    'activity' => $activity->title,
                    'state' => $activity->state(),
                    'slots' => $activity->slots->whereNotNull('slot_number')->count()." of {$activity->slot_count}",
                    'submitted' => $submitted->count(),
                    'reactions' => $submitted->sum(fn (ActivitySubmission $submission) => $submission->clappers->count()),
                    'feedback' => $submitted->whereNotNull('feedback_at')->count().' of '.$submitted->count(),
                ];
            })->values(),
        ];
    }

    private function day($date): string
    {
        return $date->setTimezone(config('khameo.timezone'))->format('M j');
    }
}
