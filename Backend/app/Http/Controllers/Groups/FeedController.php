<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\ActivitySlot;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Support\GroupViewer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * A public group's Feed and a Member's own submissions (docs/api-public-groups.md sections 5–6).
 * The Feed shows submissions of activities whose results were published; everyone in the group can clap.
 * Coach feedback is private: only the member who submitted reads it, on their own submission.
 */
class FeedController extends Controller
{
    private const PER_PAGE = 6;

    /** GET /api/groups/{group}/feed?activity=&sort=newest|oldest&page= */
    public function index(Request $request, Group $group): JsonResponse
    {
        $viewer = $this->viewer($request, $group);
        $filters = $request->validate([
            'activity' => ['nullable', 'integer'],
            'sort' => ['nullable', 'in:newest,oldest'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $page = (int) ($filters['page'] ?? 1);

        $published = $group->activities()->active()->whereNotNull('results_published_at')->withCount('submissions')->orderByDesc('results_published_at')->get();

        $query = ActivitySubmission::query()
            ->whereIn('activity_id', $published->pluck('id'))
            ->when($filters['activity'] ?? null, fn (Builder $query, $id) => $query->where('activity_id', $id))
            ->with(['member.user', 'activity', 'clappers'])
            ->join('activities', 'activities.id', '=', 'activity_submissions.activity_id')
            ->select('activity_submissions.*')
            ->orderBy('activities.results_published_at', ($filters['sort'] ?? 'newest') === 'oldest' ? 'asc' : 'desc')
            ->orderBy('activity_submissions.id');

        $total = (clone $query)->count();
        $posts = $query->forPage($page, self::PER_PAGE)->get();
        $slots = ActivitySlot::whereIn('activity_id', $posts->pluck('activity_id'))->get()->keyBy(fn ($slot) => $slot->activity_id.':'.$slot->group_member_id);

        return response()->json([
            'activities' => $published->map(fn (Activity $activity) => [
                'id' => $activity->id,
                'title' => $activity->title,
                'published_at' => $activity->results_published_at->toIso8601String(),
                'posts' => $activity->submissions_count,
            ]),
            'posts' => $posts->map(fn (ActivitySubmission $submission) => [
                'id' => $submission->id,
                'name' => $submission->member->user->name,
                'mine' => $submission->group_member_id === $viewer->membership->id,
                'slot' => $slots->get($submission->activity_id.':'.$submission->group_member_id)?->slot_number,
                'activity_id' => $submission->activity_id,
                'activity' => $submission->activity->title,
                'published_at' => $submission->activity->results_published_at->toIso8601String(),
                'prompt' => $submission->analysis['prompt'] ?? ($submission->activity->questions[0] ?? null),
                'duration_seconds' => $submission->analysis['duration_seconds'] ?? null,
                'claps' => $submission->clappers->count(),
                'clapped' => $submission->clappers->contains('id', $request->user()->id),
            ]),
            'total' => $total,
            'page' => $page,
            'per_page' => self::PER_PAGE,
        ]);
    }

    /** POST /api/groups/{group}/feed/{submission}/clap and DELETE: clap (once) or take it back. */
    public function clap(Request $request, Group $group, ActivitySubmission $submission): JsonResponse
    {
        $this->viewer($request, $group);
        abort_unless($submission->activity->results_published_at !== null, 404);

        $submission->clappers()->syncWithoutDetaching([$request->user()->id]);

        return response()->json(['claps' => $submission->clappers()->count(), 'clapped' => true]);
    }

    public function unclap(Request $request, Group $group, ActivitySubmission $submission): JsonResponse
    {
        $this->viewer($request, $group);
        $submission->clappers()->detach($request->user()->id);

        return response()->json(['claps' => $submission->clappers()->count(), 'clapped' => false]);
    }

    /** GET /api/groups/{group}/my-submissions: everything you submitted here, newest first. */
    public function mine(Request $request, Group $group): JsonResponse
    {
        $viewer = $this->viewer($request, $group);

        $submissions = ActivitySubmission::where('group_member_id', $viewer->membership->id)
            ->with(['activity', 'clappers'])
            ->latest('submitted_at')
            ->get()
            ->unique('activity_id')
            ->values();

        return response()->json([
            'submissions' => $submissions->map(fn (ActivitySubmission $submission) => $this->summary($submission, $viewer)),
        ]);
    }

    /** GET /api/groups/{group}/my-submissions/{submission}: your recording, your claps and your Coach's feedback. */
    public function show(Request $request, Group $group, ActivitySubmission $submission): JsonResponse
    {
        $viewer = $this->viewer($request, $group);
        abort_unless($submission->group_member_id === $viewer->membership->id, 404);
        $submission->load(['activity', 'clappers', 'feedbackAuthor']);

        return response()->json([
            ...$this->summary($submission, $viewer),
            'prompt' => $submission->analysis['prompt'] ?? ($submission->activity->questions[0] ?? null),
            'questions' => $submission->activity->questions ?? [],
            'feedback' => $submission->feedback_at ? [
                'text' => $submission->feedback,
                'coach' => $submission->feedbackAuthor?->name,
                'sent_at' => $submission->feedback_at->toIso8601String(),
            ] : null,
        ]);
    }

    private function summary(ActivitySubmission $submission, GroupViewer $viewer): array
    {
        $slot = $submission->activity->slots()->where('group_member_id', $viewer->membership->id)->value('slot_number');

        return [
            'id' => $submission->id,
            'activity_id' => $submission->activity_id,
            'title' => $submission->activity->title,
            'type' => $submission->activity->typeLabel(),
            'slot' => $slot,
            'submitted_at' => $submission->submitted_at->toIso8601String(),
            'duration_seconds' => $submission->analysis['duration_seconds'] ?? null,
            'claps' => $submission->clappers->count(),
            'published' => $submission->activity->results_published_at !== null,
            'feedback_received' => $submission->feedback_at !== null,
        ];
    }

    /** Public groups only; anyone in the group. */
    private function viewer(Request $request, Group $group): GroupViewer
    {
        abort_unless($group->isPublic(), 404);

        return GroupViewer::for($group, $request->user());
    }
}
