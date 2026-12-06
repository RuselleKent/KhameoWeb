<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\ActivitySlot;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Services\PublicActivityBoard;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * Slots of a public-group activity (docs/api-public-groups.md section 3): the slot board for Hosts,
 * joining and leaving for Members, "Notify me", and publishing the submissions to the Feed.
 * When a slot frees up, the first person on the waitlist gets it.
 */
class ActivitySlotController extends Controller
{
    /** GET /api/groups/{group}/activities/{activity}/slots */
    public function show(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = $this->viewer($request, $group, $activity);
        $viewer->require(['publicHost', 'publicCohost', 'publicCoach'], 'The slot board is for the group’s hosts and Coach.');

        return response()->json($this->board($viewer, $activity));
    }

    /** PUT /api/groups/{group}/activities/{activity}/slots { count }: more slots, or fewer empty ones. */
    public function resize(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = $this->manager($request, $group, $activity);
        $taken = $activity->slots()->held()->max('slot_number') ?? 0;
        $count = (int) $request->validate([
            'count' => ['required', 'integer', 'min:'.max(1, $activity->slots()->held()->count()), 'max:'.$group->maxSlots()],
        ], [
            'count.min' => 'That many slots are already taken.',
            'count.max' => 'Slots can’t be more than half the group’s members.',
        ])['count'];

        DB::transaction(function () use ($activity, $count, $taken) {
            // Fewer slots: people in high-numbered slots move down into empty ones first.
            if ($count < $taken) {
                $free = array_values(array_diff(range(1, $count), $activity->slots()->held()->pluck('slot_number')->all()));
                foreach ($activity->slots()->held()->where('slot_number', '>', $count)->orderBy('slot_number')->get() as $index => $slot) {
                    $slot->update(['slot_number' => $free[$index]]);
                }
            }
            $activity->forceFill(['slot_count' => $count])->save();
            $this->fillFromWaitlist($activity);
        });

        $group->record($viewer->user, GroupEvent::TYPE_ACTIVITIES, 'Changed the slots of', $activity->title, $group->path("activities/{$activity->id}/slots"), " to {$count}");

        return response()->json($this->board($viewer, $activity->fresh()));
    }

    /** POST /api/groups/{group}/activities/{activity}/slots/{number}/release: frees a slot whose holder hasn't submitted. */
    public function release(Request $request, Group $group, Activity $activity, int $number): JsonResponse
    {
        $viewer = $this->manager($request, $group, $activity);
        $slot = $activity->slots()->where('slot_number', $number)->with('member.user')->firstOrFail();

        abort_if($activity->submissions()->where('group_member_id', $slot->group_member_id)->exists(), 409, 'They already submitted, so the slot stays theirs.');

        DB::transaction(function () use ($activity, $slot) {
            $slot->delete();
            $this->fillFromWaitlist($activity);
        });

        $group->record($viewer->user, GroupEvent::TYPE_ACTIVITIES, 'Released slot', "#{$number} · {$activity->title}", $group->path("activities/{$activity->id}/slots"), " from {$slot->member->user->name}");

        return response()->json($this->board($viewer, $activity->fresh()));
    }

    /** POST /api/groups/{group}/activities/{activity}/waitlist/promote: the first in line gets a slot (a new one if all are taken). */
    public function promote(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = $this->manager($request, $group, $activity);
        $next = $activity->slots()->waiting()->first() ?? abort(409, 'Nobody is on the waitlist.');

        DB::transaction(function () use ($activity, $next, $group) {
            if ($this->openNumber($activity) === null) {
                abort_if($activity->slot_count >= $group->maxSlots(), 409, 'This activity already has the most slots it can have.');
                $activity->forceFill(['slot_count' => $activity->slot_count + 1])->save();
            }
            $next->update(['slot_number' => $this->openNumber($activity)]);
        });

        return response()->json($this->board($viewer, $activity->fresh()));
    }

    /** POST /api/groups/{group}/activities/{activity}/join: a Member takes the next open slot, or joins the waitlist. */
    public function join(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = $this->viewer($request, $group, $activity);
        $viewer->require(['member'], 'Members join activities.');
        abort_unless($activity->state() === Activity::STATE_OPEN, 409, 'This activity isn’t open for joining.');

        $slot = DB::transaction(function () use ($activity, $viewer) {
            $existing = $activity->slots()->where('group_member_id', $viewer->membership->id)->first();
            if ($existing) {
                return $existing;
            }

            $number = $this->openNumber($activity);
            abort_if($number === null && ! $activity->waitlist_enabled, 409, 'Every slot is taken.');

            return $activity->slots()->create([
                'group_member_id' => $viewer->membership->id,
                'slot_number' => $number,
                'joined_at' => now(),
            ]);
        });

        return response()->json((new PublicActivityBoard($viewer))->card($activity->fresh(['slots', 'submissions.clappers', 'creator'])), $slot->wasRecentlyCreated ? 201 : 200);
    }

    /** DELETE /api/groups/{group}/activities/{activity}/join: a Member gives their slot (or waitlist place) back. */
    public function leave(Request $request, Group $group, Activity $activity): Response
    {
        $viewer = $this->viewer($request, $group, $activity);
        $slot = $activity->slots()->where('group_member_id', $viewer->membership->id)->firstOrFail();
        abort_if($activity->submissions()->where('group_member_id', $viewer->membership->id)->exists(), 409, 'You already submitted, so your slot stays yours.');

        DB::transaction(function () use ($activity, $slot) {
            $slot->delete();
            $this->fillFromWaitlist($activity);
        });

        return response()->noContent();
    }

    /** POST /api/groups/{group}/activities/{activity}/watch and DELETE: "Notify me" when it opens. */
    public function watch(Request $request, Group $group, Activity $activity): Response
    {
        $this->viewer($request, $group, $activity);
        $activity->watchers()->syncWithoutDetaching([$request->user()->id]);

        return response()->noContent();
    }

    public function unwatch(Request $request, Group $group, Activity $activity): Response
    {
        $this->viewer($request, $group, $activity);
        $activity->watchers()->detach($request->user()->id);

        return response()->noContent();
    }

    /** POST /api/groups/{group}/activities/{activity}/publish-results: the submissions go to the Feed. */
    public function publishResults(Request $request, Group $group, Activity $activity): JsonResponse
    {
        $viewer = $this->viewer($request, $group, $activity);
        abort_unless($viewer->isPrimaryHost() || $viewer->can('publish_activities'), 403, 'Only a Host or Co-Host publishes to the Feed.');
        abort_unless($activity->state() === Activity::STATE_LOCKED, 409, 'Submissions go to the Feed once the activity closes.');

        $activity->forceFill(['results_published_at' => now()])->save();
        $group->record($viewer->user, GroupEvent::TYPE_ACTIVITIES, 'Posted to the Feed:', $activity->title, $group->path('feed'));

        return response()->json(['id' => $activity->id, 'state' => $activity->state()]);
    }

    /** Who holds each slot, with their progress, and the waitlist in order. */
    private function board(GroupViewer $viewer, Activity $activity): array
    {
        $activity->load(['slots.member.user', 'submissions', 'creator']);
        $submitted = $activity->submissions->pluck('group_member_id');
        $held = $activity->slots->whereNotNull('slot_number')->keyBy('slot_number');

        return [
            'activity' => [
                'id' => $activity->id,
                'title' => $activity->title,
                'type' => $activity->typeLabel(),
                'state' => $activity->state(),
                'questions' => $activity->questions ?? [],
                'answer_seconds' => $activity->answer_seconds,
                'due_at' => $activity->due_at->toIso8601String(),
                'release_at' => $activity->due_at->subDay()->toIso8601String(),
                'slot_count' => $activity->slot_count,
                'waitlist_enabled' => $activity->waitlist_enabled,
                'results_published_at' => $activity->results_published_at?->toIso8601String(),
            ],
            'member_count' => $viewer->group->members()->active()->count(),
            'max_slots' => $viewer->group->maxSlots(),
            'can_manage' => $viewer->isPrimaryHost() || $viewer->can('manage_slots'),
            'can_publish' => $viewer->isPrimaryHost() || $viewer->can('publish_activities'),
            'slots' => collect(range(1, max(1, $activity->slot_count)))->map(function ($number) use ($held, $submitted) {
                $slot = $held->get($number);

                return [
                    'number' => $number,
                    'member' => $slot ? ['id' => $slot->member->id, 'name' => $slot->member->user->name] : null,
                    'status' => ! $slot ? null : ($submitted->contains($slot->group_member_id) ? 'Submitted' : ($slot->attempts_used > 0 ? 'Draft' : 'No attempt yet')),
                    'joined_at' => $slot?->joined_at->toIso8601String(),
                ];
            })->values(),
            'waitlist' => $activity->slots->whereNull('slot_number')->sortBy('joined_at')->values()->map(fn (ActivitySlot $slot) => [
                'id' => $slot->id,
                'name' => $slot->member->user->name,
                'joined_at' => $slot->joined_at->toIso8601String(),
            ]),
        ];
    }

    /** The lowest open slot number, or null when every slot is taken. */
    private function openNumber(Activity $activity): ?int
    {
        $taken = $activity->slots()->held()->pluck('slot_number')->all();
        $open = array_diff(range(1, max(1, $activity->slot_count)), $taken);

        return $open ? min($open) : null;
    }

    /** Gives open slots to the waitlist, first in line first. */
    private function fillFromWaitlist(Activity $activity): void
    {
        while (($number = $this->openNumber($activity)) !== null && ($next = $activity->slots()->waiting()->first())) {
            $next->update(['slot_number' => $number]);
        }
    }

    private function viewer(Request $request, Group $group, Activity $activity): GroupViewer
    {
        abort_unless($group->isPublic() && $activity->hasSlots(), 404);
        $viewer = GroupViewer::for($group, $request->user());
        (new PublicActivityBoard($viewer))->ensureVisible($activity);

        return $viewer;
    }

    /** The Primary Host, or a Co-Host when the group lets Co-Hosts manage slots. */
    private function manager(Request $request, Group $group, Activity $activity): GroupViewer
    {
        $viewer = $this->viewer($request, $group, $activity);
        abort_unless($viewer->isPrimaryHost() || $viewer->can('manage_slots'), 403, 'Only the Primary Host (or a Co-Host they allow) manages slots.');

        return $viewer;
    }
}
