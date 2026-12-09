<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\ActivitySlot;
use App\Models\ActivitySubmission;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Support\GroupViewer;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Activities in a public group (docs/api-public-groups.md sections 1–4). Each activity owns its slots;
 * members join to take one (or wait in line). Coaches write activities, a Host or Co-Host publishes them.
 * No scores: Coaches give text feedback, everyone claps in the Feed once results are published.
 */
class PublicActivityBoard
{
    public function __construct(private readonly GroupViewer $viewer) {}

    /** GET /activities: everything for hosts, a Coach's own activities, live ones for Members. */
    public function index(): array
    {
        $group = $this->viewer->group;
        $query = $group->activities()->active()->with(['creator', 'slots', 'submissions.clappers']);

        if ($this->viewer->isCoach()) {
            $query->where('created_by', $this->viewer->user->id);
        } elseif ($this->viewer->isMember()) {
            $query->live();
        } else {
            // Hosts don't see a Coach's unfinished drafts.
            $query->where(fn ($query) => $query->where('approval', '!=', Activity::APPROVAL_DRAFT)->orWhere('created_by', $this->viewer->user->id));
        }

        $activities = $query->get();
        $watching = DB::table('activity_watchers')->where('user_id', $this->viewer->user->id)->pluck('activity_id');

        return [
            'member_count' => $group->members()->active()->count(),
            'max_slots' => $group->maxSlots(),
            'can_create' => ! $this->viewer->isMember(),
            'can_publish' => $this->viewer->isPrimaryHost() || $this->viewer->can('publish_activities'),
            'can_manage_slots' => $this->viewer->isPrimaryHost() || $this->viewer->can('manage_slots'),
            'activities' => $activities->map(fn (Activity $activity) => $this->card($activity, $watching->contains($activity->id)))->values(),
        ];
    }

    /** One activity card. `my` is the signed-in person's place in it. */
    public function card(Activity $activity, bool $watching = false): array
    {
        $held = $activity->slots->whereNotNull('slot_number');
        $waiting = $activity->slots->whereNull('slot_number')->sortBy('joined_at')->values();
        $submissions = $activity->submissions->sortByDesc('attempt')->unique('group_member_id');
        $mySlot = $activity->slots->firstWhere('group_member_id', $this->viewer->membership->id);
        $mySubmission = $submissions->firstWhere('group_member_id', $this->viewer->membership->id);
        $submittedIds = $submissions->pluck('group_member_id');

        return [
            'id' => $activity->id,
            'title' => $activity->title,
            'state' => $activity->state(),
            'approval' => $activity->approval,
            'review_note' => $activity->review_note,
            'type' => $activity->typeLabel(),
            'questions' => $activity->questions ?? [],
            'think_seconds' => $activity->think_seconds,
            'answer_seconds' => $activity->answer_seconds,
            'attempts' => $activity->attempts,
            'opens_at' => $activity->opens_at->toIso8601String(),
            'due_at' => $activity->due_at->toIso8601String(),
            'results_published_at' => $activity->results_published_at?->toIso8601String(),
            'slot_count' => $activity->slot_count,
            'taken' => $held->count(),
            'waitlist' => $waiting->count(),
            'waitlist_enabled' => $activity->waitlist_enabled,
            'submitted' => $submissions->count(),
            'no_attempt' => $held->filter(fn (ActivitySlot $slot) => $slot->attempts_used === 0 && ! $submittedIds->contains($slot->group_member_id))->count(),
            'claps' => $submissions->sum(fn (ActivitySubmission $submission) => $submission->clappers->count()),
            'feedback_given' => $submissions->whereNotNull('feedback_at')->count(),
            'created_by' => $activity->creator?->name,
            'mine' => $activity->created_by === $this->viewer->user->id,
            'my' => [
                'slot_number' => $mySlot?->slot_number,
                'waiting_position' => $mySlot && $mySlot->slot_number === null ? $waiting->search(fn ($slot) => $slot->id === $mySlot->id) + 1 : null,
                'attempts_used' => $mySlot?->attempts_used ?? 0,
                'submission_id' => $mySubmission?->id,
                'watching' => $watching,
            ],
        ];
    }

    /** GET /activities/{activity}: the card plus who holds which slot (hosts and its Coach). */
    public function show(Activity $activity): array
    {
        $this->ensureVisible($activity);
        $activity->load(['creator', 'slots.member.user', 'submissions.clappers']);

        return [
            ...$this->card($activity, $activity->watchers()->whereKey($this->viewer->user->id)->exists()),
            'max_slots' => $this->viewer->group->maxSlots(),
            'release_at' => $activity->due_at->subDay()->toIso8601String(),
            'can_edit' => $activity->isEditable() && ($activity->created_by === $this->viewer->user->id || $this->viewer->isPrimaryHost()),
            'can_publish' => $activity->approval === Activity::APPROVAL_PENDING && ($this->viewer->isPrimaryHost() || $this->viewer->can('publish_activities')),
        ];
    }

    /** POST /activities: anyone who runs or coaches the group. A Coach's goes to the Hosts unless they let it open right away. */
    public function store(array $data): array
    {
        abort_if($this->viewer->isMember(), 403, 'Members join activities; the Coach and Hosts create them.');

        $activity = DB::transaction(function () use ($data) {
            $activity = $this->viewer->group->activities()->make($this->attributes($data));
            $activity->created_by = $this->viewer->user->id;
            $activity->approval = $this->approvalFor($data['send']);
            if ($activity->approval === Activity::APPROVAL_APPROVED) {
                $activity->opens_at = now();
            }
            $activity->save();

            return $activity;
        });

        $this->record($activity);

        return ['id' => $activity->id, 'state' => $activity->state()];
    }

    /** PUT /activities/{activity}: its writer (or the Primary Host) while it's a draft or waiting. */
    public function update(Activity $activity, array $data): array
    {
        abort_unless($activity->created_by === $this->viewer->user->id || $this->viewer->isPrimaryHost(), 403, 'Only whoever created it can edit this activity.');
        abort_unless($activity->isEditable(), 409, 'This activity is already open, so it can’t be edited.');

        $activity->fill($this->attributes($data));
        $activity->approval = $this->approvalFor($data['send']);
        if ($activity->approval === Activity::APPROVAL_APPROVED) {
            $activity->opens_at = now();
        }
        $activity->save();
        $this->record($activity);

        return ['id' => $activity->id, 'state' => $activity->state()];
    }

    /** POST /activities/{activity}/approve: a Host or Co-Host publishes a Coach's activity; its slots open. */
    public function publish(Activity $activity, ?string $note): array
    {
        abort_unless($this->viewer->isPrimaryHost() || $this->viewer->can('publish_activities'), 403, 'Only a Host or Co-Host publishes activities.');
        abort_unless($activity->approval === Activity::APPROVAL_PENDING, 409, 'This activity isn’t waiting to be published.');

        $activity->forceFill([
            'approval' => Activity::APPROVAL_APPROVED,
            'opens_at' => now(),
            'review_note' => $note,
            'reviewed_by' => $this->viewer->user->id,
            'reviewed_at' => now(),
        ])->save();

        $this->viewer->group->record($this->viewer->user, GroupEvent::TYPE_ACTIVITIES, 'Published', $activity->title, $this->viewer->group->path("activities/{$activity->id}/slots"));

        return ['id' => $activity->id, 'state' => $activity->state()];
    }

    /** Members see live activities; Hosts see everything but drafts; a Coach their own. */
    public function ensureVisible(Activity $activity): void
    {
        $visible = match (true) {
            $this->viewer->isMember() => $activity->isLive(),
            $this->viewer->isCoach() => $activity->created_by === $this->viewer->user->id || $activity->isLive(),
            default => $activity->approval !== Activity::APPROVAL_DRAFT || $activity->created_by === $this->viewer->user->id,
        };

        abort_unless($visible, 404);
    }

    /** Sent by a Coach: waits for a Host when the group asks for that. Kept as a draft when not sent. */
    private function approvalFor(bool $send): string
    {
        if (! $send) {
            return Activity::APPROVAL_DRAFT;
        }

        $needsHost = $this->viewer->isCoach() && $this->viewer->group->setting('coach_questions_need_publishing');

        return $needsHost ? Activity::APPROVAL_PENDING : Activity::APPROVAL_APPROVED;
    }

    private function attributes(array $data): array
    {
        $questions = array_values(array_filter(array_map('trim', $data['questions'])));

        return [
            'title' => trim($data['title']),
            'instructions' => null,
            'time_limit_minutes' => (int) ceil(count($questions) * ($data['answer_seconds'] + $data['think_seconds']) / 60) ?: 1,
            'delivery_method' => Activity::METHOD_PRACTICE,
            'delivery_goal' => null,
            'questions' => $questions,
            'topic' => null,
            'criteria' => ['pillars' => [], 'custom' => []],
            'opens_at' => now(),
            'due_at' => CarbonImmutable::parse($data['due_at'])->utc(),
            'attempts' => $data['attempts'],
            'slot_count' => $data['slot_count'],
            'waitlist_enabled' => $data['waitlist_enabled'],
            'think_seconds' => $data['think_seconds'],
            'answer_seconds' => $data['answer_seconds'],
        ];
    }

    private function record(Activity $activity): void
    {
        $action = match ($activity->approval) {
            Activity::APPROVAL_PENDING => 'Sent for publishing',
            Activity::APPROVAL_APPROVED => 'Published',
            default => 'Saved a draft of',
        };

        $this->viewer->group->record($this->viewer->user, GroupEvent::TYPE_ACTIVITIES, $action, $activity->title, $this->viewer->group->path('activities'));
    }

    /** Names of everyone in a list of memberships, by id. */
    public static function names(Collection $memberIds): Collection
    {
        return GroupMember::with('user')->whereKey($memberIds)->get()->mapWithKeys(fn ($member) => [$member->id => $member->user->name]);
    }
}
