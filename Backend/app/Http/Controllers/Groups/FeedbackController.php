<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * A public group's Coach gives text feedback, no scores (docs/api-public-groups.md section 7).
 * The queue lists the Coach's live activities and, for one of them, every submission and its feedback.
 */
class FeedbackController extends Controller
{
    public const MAX_LENGTH = 1000;

    /** GET /api/groups/{group}/feedback-queue?activity= */
    public function queue(Request $request, Group $group): JsonResponse
    {
        $viewer = $this->coach($request, $group);

        $activities = $group->activities()->active()->live()
            ->where('created_by', $viewer->user->id)
            ->with(['submissions', 'slots'])
            ->orderByDesc('due_at')
            ->get();

        $chosen = $activities->firstWhere('id', (int) $request->query('activity'))
            ?? $activities->first(fn (Activity $activity) => $activity->submissions->whereNull('feedback_at')->isNotEmpty())
            ?? $activities->first();

        $rows = [];
        if ($chosen) {
            $chosen->load('submissions.member.user');
            $slots = $chosen->slots->keyBy('group_member_id');
            $rows = $chosen->submissions->sortByDesc('attempt')->unique('group_member_id')->sortBy('submitted_at')->values()->map(fn (ActivitySubmission $submission) => [
                'id' => $submission->id,
                'member' => $submission->member->user->name,
                'slot' => $slots->get($submission->group_member_id)?->slot_number,
                'submitted_at' => $submission->submitted_at->toIso8601String(),
                'duration_seconds' => $submission->analysis['duration_seconds'] ?? null,
                'prompt' => $submission->analysis['prompt'] ?? ($chosen->questions[0] ?? null),
                'feedback' => $submission->feedback,
                'feedback_at' => $submission->feedback_at?->toIso8601String(),
            ])->all();
        }

        return response()->json([
            'activities' => $activities->map(fn (Activity $activity) => [
                'id' => $activity->id,
                'title' => $activity->title,
                'state' => $activity->state(),
                'due_at' => $activity->due_at->toIso8601String(),
                'submitted' => $activity->submissions->unique('group_member_id')->count(),
                'to_give' => $activity->submissions->unique('group_member_id')->whereNull('feedback_at')->count(),
                'slot_count' => $activity->slot_count,
                'taken' => $activity->slots->whereNotNull('slot_number')->count(),
            ]),
            'activity' => $chosen ? ['id' => $chosen->id, 'title' => $chosen->title, 'questions' => $chosen->questions ?? []] : null,
            'rows' => $rows,
            'given_total' => ActivitySubmission::whereIn('activity_id', $activities->pluck('id'))->where('feedback_by', $viewer->user->id)->count(),
            'max_length' => self::MAX_LENGTH,
        ]);
    }

    /** PUT /api/groups/{group}/submissions/{submission}/feedback { text } */
    public function store(Request $request, Group $group, ActivitySubmission $submission): JsonResponse
    {
        $viewer = $this->coach($request, $group);
        abort_unless($submission->activity->created_by === $viewer->user->id || $viewer->isPrimaryHost(), 403, 'You give feedback on the activities you wrote.');

        $text = $request->validate(['text' => ['required', 'string', 'max:'.self::MAX_LENGTH]], ['text.required' => 'Write your feedback first.'])['text'];

        $first = $submission->feedback_at === null;
        $submission->forceFill(['feedback' => trim($text), 'feedback_by' => $viewer->user->id, 'feedback_at' => now()])->save();

        if ($first) {
            $group->record($viewer->user, GroupEvent::TYPE_ACTIVITIES, 'Gave feedback to', $submission->member->user->name, $group->path('feed'), " on {$submission->activity->title}");
        }

        return response()->json(['id' => $submission->id, 'feedback' => $submission->feedback, 'feedback_at' => $submission->feedback_at->toIso8601String()]);
    }

    private function coach(Request $request, Group $group): GroupViewer
    {
        abort_unless($group->isPublic(), 404);
        $viewer = GroupViewer::for($group, $request->user());
        abort_unless($viewer->isCoach() || $viewer->isPrimaryHost(), 403, 'Only the Coach gives feedback.');

        return $viewer;
    }
}
