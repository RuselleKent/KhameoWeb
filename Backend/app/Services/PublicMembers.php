<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\ActivitySlot;
use App\Models\ActivitySubmission;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Support\GroupViewer;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * A public group's people (docs/api-members.md sections 2–4). The Primary Host sees everyone (with emails)
 * and changes roles, suspends and removes; a Co-Host views the list; a Coach sees who holds a slot in the
 * activities they wrote.
 *
 * Status: Suspended, Waitlisted (waiting for a slot right now), Active (did something in the last 30 days),
 * or Inactive.
 */
class PublicMembers
{
    public const STATUSES = ['Active', 'Waitlisted', 'Inactive', 'Suspended'];

    public function __construct(private readonly GroupViewer $viewer) {}

    public function index(Request $request): array
    {
        if ($this->viewer->isCoach()) {
            return $this->slotHolders();
        }

        $this->viewer->require(['publicHost', 'publicCohost'], 'Only the group’s hosts see the member list.');

        $filters = $request->validate([
            'role' => ['nullable', 'in:all,primary_host,co_host,coach,member'],
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:all,'.implode(',', self::STATUSES)],
            'joined' => ['nullable', 'regex:/^(any|\d{4}-\d{2})$/'],
            'activity' => ['nullable', 'in:any,slot,none'],
            'sort' => ['nullable', 'in:active,name,newest'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'in:10,25,50'],
        ]);

        $rows = $this->rows();
        $counts = ['all' => $rows->count(), ...collect(GroupMember::ROLE_LABELS)->keys()->mapWithKeys(fn ($role) => [$role => $rows->where('role', $role)->count()])->all()];
        $text = mb_strtolower(trim($filters['search'] ?? ''));

        $rows = $rows
            ->when(($filters['role'] ?? 'all') !== 'all', fn ($rows) => $rows->where('role', $filters['role']))
            ->when(($filters['status'] ?? 'all') !== 'all', fn ($rows) => $rows->where('status', $filters['status']))
            ->when(($filters['joined'] ?? 'any') !== 'any', fn ($rows) => $rows->filter(fn ($row) => str_starts_with($row['joined_at'], $filters['joined'])))
            ->when(($filters['activity'] ?? 'any') !== 'any', fn ($rows) => $rows->filter(fn ($row) => ($filters['activity'] === 'slot') === ($row['slot'] !== null)))
            ->when($text !== '', fn ($rows) => $rows->filter(fn ($row) => str_contains(mb_strtolower($row['name'].' '.($row['email'] ?? '')), $text)));

        $rows = match ($filters['sort'] ?? 'active') {
            'name' => $rows->sortBy('name'),
            'newest' => $rows->sortByDesc('joined_at'),
            default => $rows->sortByDesc('last_active_at'),
        };

        $perPage = (int) ($filters['per_page'] ?? 10);
        $page = (int) ($filters['page'] ?? 1);

        return [
            'view' => 'list',
            'can_manage' => $this->viewer->isPrimaryHost(),
            'counts' => $counts,
            'join_requests' => $this->viewer->isPrimaryHost() ? $this->viewer->group->joinRequests()->pending()->count() : null,
            'months' => $this->rows()->map(fn ($row) => substr($row['joined_at'], 0, 7))->unique()->sortDesc()->values(),
            'rows' => $rows->forPage($page, $perPage)->values(),
            'total' => $rows->count(),
            'page' => $page,
            'per_page' => $perPage,
        ];
    }

    /** One member's page: profile, numbers, every activity and their part in it. */
    public function show(GroupMember $member): array
    {
        $this->viewer->require(['publicHost', 'publicCohost'], 'Only the group’s hosts open member pages.');
        $member->load('user');
        $row = $this->rows()->firstWhere('id', $member->id) ?? abort(404);

        $activities = $this->activities();
        $slots = ActivitySlot::where('group_member_id', $member->id)->get()->keyBy('activity_id');
        $submissions = ActivitySubmission::where('group_member_id', $member->id)->with('clappers')->get()->keyBy('activity_id');
        $joinedThrough = $this->viewer->group->joinRequests()->where('user_id', $member->user_id)->where('status', 'approved')->latest('decided_at')->with('decider')->first();

        return [
            ...$row,
            'bio' => $member->user->bio ?? null,
            'joined_through' => $joinedThrough ? 'Invite link'.($joinedThrough->decider ? ", approved by {$joinedThrough->decider->name}" : '') : 'Added by the group',
            'current_slots' => $activities->filter(fn ($activity) => $activity->state() === Activity::STATE_OPEN && $slots->get($activity->id)?->slot_number)
                ->map(fn ($activity) => "{$activity->title} · #{$slots->get($activity->id)->slot_number}")->values(),
            'waitlists' => $activities->filter(fn ($activity) => $slots->has($activity->id) && $slots->get($activity->id)->slot_number === null)->pluck('title')->values(),
            'stats' => [
                ['label' => 'Activities joined', 'value' => $slots->count().' of '.$activities->count()],
                ['label' => 'Reactions received', 'value' => $submissions->sum(fn ($submission) => $submission->clappers->count())],
                ['label' => 'Coach feedback', 'value' => $submissions->whereNotNull('feedback_at')->count()],
                ['label' => 'Submitted', 'value' => $submissions->count()],
            ],
            'history' => $activities->map(function (Activity $activity) use ($slots, $submissions) {
                $slot = $slots->get($activity->id);
                $submission = $submissions->get($activity->id);

                return [
                    'activity_id' => $activity->id,
                    'activity' => $activity->title,
                    'due_at' => $activity->due_at->toIso8601String(),
                    'slot' => $slot?->slot_number,
                    'waiting' => $slot !== null && $slot->slot_number === null,
                    'status' => match (true) {
                        $submission && $activity->results_published_at !== null => 'Published',
                        $submission !== null => 'Submitted',
                        $slot && $slot->attempts_used > 0 => 'Draft',
                        $slot !== null => 'No attempt yet',
                        default => 'Not joined',
                    },
                    'reactions' => $activity->results_published_at ? $submission?->clappers->count() : null,
                    'feedback' => $submission ? ($submission->feedback_at ? 'Received' : 'Pending') : null,
                ];
            })->values(),
            'can_manage' => $this->viewer->isPrimaryHost() && $member->role !== GroupMember::ROLE_PRIMARY_HOST,
        ];
    }

    public function changeRole(GroupMember $member, string $role): array
    {
        $this->manageable($member);
        $member->update(['role' => $role]);
        $this->viewer->group->record($this->viewer->user, GroupEvent::TYPE_MEMBERS, 'Changed the role of', $member->user->name, $this->viewer->group->path("members/{$member->id}"), ' to '.GroupMember::ROLE_LABELS[$role]);

        return $this->show($member->fresh());
    }

    public function setSuspended(GroupMember $member, bool $suspended): array
    {
        $this->manageable($member);
        $member->update(['status' => $suspended ? GroupMember::STATUS_SUSPENDED : GroupMember::STATUS_ACTIVE]);
        $this->viewer->group->record($this->viewer->user, GroupEvent::TYPE_MEMBERS, $suspended ? 'Suspended' : 'Reinstated', $member->user->name, $this->viewer->group->path("members/{$member->id}"));

        return $this->show($member->fresh());
    }

    /** Takes them out of the group with their slots and submissions. */
    public function remove(GroupMember $member): void
    {
        $this->manageable($member);

        DB::transaction(function () use ($member) {
            $member->activitySlots()->delete();
            $this->viewer->group->record($this->viewer->user, GroupEvent::TYPE_MEMBERS, 'Removed', $member->user->name, $this->viewer->group->path('members'), ' from the group');
            $member->delete();
        });
    }

    /** Only the Primary Host changes people, never themselves. */
    private function manageable(GroupMember $member): void
    {
        abort_unless($this->viewer->isPrimaryHost(), 403, 'Only the Primary Host manages members.');
        abort_if($member->role === GroupMember::ROLE_PRIMARY_HOST, 409, 'The Primary Host can’t be changed here.');
        $member->loadMissing('user');
    }

    /** Everyone in the group (suspended too), with what the list shows. */
    private function rows(): Collection
    {
        $group = $this->viewer->group;
        $members = $group->members()->with('user')->get();
        $activities = $this->activities();
        $slots = ActivitySlot::whereIn('activity_id', $activities->pluck('id'))->get()->groupBy('group_member_id');
        $lastSubmitted = ActivitySubmission::whereIn('activity_id', $activities->pluck('id'))->groupBy('group_member_id')->selectRaw('group_member_id, max(submitted_at) as at')->pluck('at', 'group_member_id');
        $open = $activities->filter(fn ($activity) => $activity->state() === Activity::STATE_OPEN)->pluck('title', 'id');

        return $members->map(function (GroupMember $member) use ($slots, $lastSubmitted, $open, $activities) {
            $mine = $slots->get($member->id, collect());
            $current = $mine->first(fn ($slot) => $slot->slot_number !== null && $open->has($slot->activity_id));
            $waiting = $mine->contains(fn ($slot) => $slot->slot_number === null && $open->has($slot->activity_id));
            $lastActive = collect([$member->joined_at, $mine->max('joined_at'), isset($lastSubmitted[$member->id]) ? CarbonImmutable::parse($lastSubmitted[$member->id]) : null])->filter()->max();

            return [
                'id' => $member->id,
                'name' => $member->user->name,
                'email' => $this->viewer->isPrimaryHost() ? $member->user->email : null,
                'you' => $member->user_id === $this->viewer->user->id,
                'role' => $member->role,
                'status' => match (true) {
                    $member->status === GroupMember::STATUS_SUSPENDED => 'Suspended',
                    $waiting => 'Waitlisted',
                    $lastActive->gt(now()->subDays(30)) => 'Active',
                    default => 'Inactive',
                },
                'joined_at' => $member->joined_at->toIso8601String(),
                'activities' => $mine->count().' of '.$activities->count(),
                'slot' => $current ? $open[$current->activity_id].' · #'.$current->slot_number : ($member->role === GroupMember::ROLE_COACH ? 'Creates activities' : null),
                'last_active_at' => $lastActive->toIso8601String(),
            ];
        });
    }

    /** Live activities, newest due date first. */
    private function activities(): Collection
    {
        return $this->viewer->group->activities()->active()->live()->get();
    }

    /** A Coach's view: everyone holding a slot in an activity they wrote, with their feedback status. */
    private function slotHolders(): array
    {
        $activities = $this->viewer->group->activities()->active()->live()
            ->where('created_by', $this->viewer->user->id)
            ->with(['slots.member.user', 'submissions'])
            ->get();

        return [
            'view' => 'slots',
            'activities' => $activities->map(fn (Activity $activity) => [
                'id' => $activity->id,
                'title' => $activity->title,
                'members' => $activity->slots->whereNotNull('slot_number')->sortBy('slot_number')->values()->map(function (ActivitySlot $slot) use ($activity) {
                    $submission = $activity->submissions->sortByDesc('attempt')->firstWhere('group_member_id', $slot->group_member_id);

                    return [
                        'name' => $slot->member->user->name,
                        'slot' => $slot->slot_number,
                        'slot_status' => $submission ? 'submitted' : ($slot->attempts_used > 0 ? 'draft' : 'no attempt yet'),
                        'feedback' => $submission ? ($submission->feedback_at ? 'given' : 'toGive') : 'none',
                    ];
                }),
            ])->values(),
        ];
    }
}
