<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\StoreGroupTransferRequest;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupTransfer;
use App\Models\User;
use App\Services\GroupTransferService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/**
 * History & settings → Danger zone (docs/api-group-settings.md sections 4–5): deleting the group
 * (after a 14-day wait) and handing it to another Host. The new Host answers from the group's banner.
 */
class GroupDangerZoneController extends Controller
{
    public function __construct(private readonly GroupTransferService $transfers) {}

    /** GET /api/groups/{group}/danger */
    public function show(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json($this->danger($group));
    }

    /** POST /api/groups/{group}/deletion */
    public function requestDeletion(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        if (! $group->deletion_requested_at) {
            $group->forceFill(['deletion_requested_at' => now()])->save();
            $group->record($request->user(), GroupEvent::TYPE_SETTINGS, 'Asked to delete the group');
        }

        return response()->json($this->danger($group));
    }

    /** DELETE /api/groups/{group}/deletion */
    public function cancelDeletion(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        if ($group->deletion_requested_at) {
            $group->forceFill(['deletion_requested_at' => null])->save();
            $group->record($request->user(), GroupEvent::TYPE_SETTINGS, 'Cancelled deleting the group');
        }

        return response()->json($this->danger($group));
    }

    /** POST /api/groups/{group}/transfers { host_id, my_role, confirm_name } */
    public function requestTransfer(StoreGroupTransferRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $candidateIds = array_column($this->transfers->candidates($group), 'id');

        if (! in_array((int) $request->validated('host_id'), $candidateIds, true)) {
            throw ValidationException::withMessages(['host_id' => 'Pick a verified Host who’s in this group.']);
        }

        $this->transfers->request($group, $request->user(), User::findOrFail($request->validated('host_id')), $request->validated('my_role'));

        return response()->json($this->danger($group), 201);
    }

    /** DELETE /api/groups/{group}/transfers/{transfer}: the Primary Host takes a request back. */
    public function cancelTransfer(Group $group, GroupTransfer $transfer): JsonResponse
    {
        Gate::authorize('manage', $group);

        $transfer->delete();

        return response()->json($this->danger($group));
    }

    /** POST /api/groups/{group}/transfers/{transfer}/accept: the asked Host takes over. */
    public function acceptTransfer(Request $request, Group $group, GroupTransfer $transfer): Response
    {
        $this->authorizeAnswer($request, $group, $transfer);

        $this->transfers->accept($transfer, $request->user());

        return response()->noContent();
    }

    /** POST /api/groups/{group}/transfers/{transfer}/decline */
    public function declineTransfer(Request $request, Group $group, GroupTransfer $transfer): Response
    {
        $this->authorizeAnswer($request, $group, $transfer);

        $this->transfers->decline($transfer, $request->user());

        return response()->noContent();
    }

    /** Only the asked Host answers, while it's still waiting, and while they're still a verified Host here. */
    private function authorizeAnswer(Request $request, Group $group, GroupTransfer $transfer): void
    {
        Gate::authorize('view', $group);

        abort_unless($transfer->to_user_id === $request->user()->id, 404);
        abort_unless($transfer->status === GroupTransfer::STATUS_WAITING, 409, 'This request was already answered.');
        abort_unless($request->user()->isVerifiedHost(), 403, 'Only verified Hosts can become Primary Host.');
    }

    private function danger(Group $group): array
    {
        $group->refresh();

        return [
            'group_name' => $group->name,
            'deletion' => $group->deletion_requested_at ? [
                'requested_at' => $group->deletion_requested_at->toIso8601String(),
                'deletes_at' => $group->deletesAt()->toIso8601String(),
            ] : null,
            'transfers' => $group->transfers()
                ->whereIn('status', [GroupTransfer::STATUS_WAITING, GroupTransfer::STATUS_DECLINED])
                ->with('to')
                ->get()
                ->map(fn (GroupTransfer $transfer) => [
                    'id' => $transfer->id,
                    'host' => ['id' => $transfer->to->id, 'name' => $transfer->to->name],
                    'status' => $transfer->status,
                    'my_role' => $transfer->next_role,
                ]),
            'candidates' => $this->transfers->candidates($group),
        ];
    }
}
