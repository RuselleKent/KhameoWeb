<?php

namespace App\Http\Controllers;

use App\Http\Requests\Groups\StoreGroupRequest;
use App\Http\Resources\GroupResource;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\GroupMember;
use App\Models\GroupTransfer;
use App\Services\GroupMembershipService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * The Groups list, one group's header, creating a group and leaving one (docs/api-groups.md).
 * Everything is scoped to the signed-in user's own memberships.
 */
class GroupController extends Controller
{
    public function __construct(private readonly GroupMembershipService $memberships) {}

    /** GET /api/groups: every group the user is in, most recently joined first, with their role in each. */
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'groups' => GroupResource::collection($request->user()->groupsWithMyRole()),
        ]);
    }

    /** GET /api/groups/{group}: one group, for the banner and tabs. 404 when the user isn't in it. */
    public function show(Request $request, Group $group): JsonResponse
    {
        Gate::authorize('view', $group);

        $group->loadCount(['members' => fn ($members) => $members->active()]);
        $group->load('primaryHostMembership.user');
        $group->setRelation('myMembership', $group->membershipOf($request->user()));
        $group->setRelation('transferForMe', $group->transfers()->waiting()->where('to_user_id', $request->user()->id)->with('from')->first());

        return response()->json(GroupResource::make($group));
    }

    /**
     * POST /api/groups (multipart): a verified Host creates a group and becomes its Primary Host.
     * Answers { id }. 403 when the account isn't a verified Host.
     */
    public function store(StoreGroupRequest $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->isVerifiedHost(), 403, 'Only verified Hosts can create groups.');

        $group = DB::transaction(function () use ($request, $user) {
            $group = Group::create([
                ...$request->safe()->only(['name', 'description', 'category', 'privacy', 'kind']),
                'organization' => $request->validated('kind') === Group::KIND_SCHOOL ? $request->validated('organization') : null,
                'status' => Group::STATUS_ACTIVE,
            ]);

            if ($request->hasFile('cover')) {
                $group->cover_path = $request->file('cover')->storeAs("group-images/{$group->id}", 'cover-'.now()->timestamp.'.'.$request->file('cover')->extension(), 'local');
            }

            $group->profile_updated_by = $user->id;
            $group->profile_updated_at = now();
            $group->save();

            $group->members()->create([
                'user_id' => $user->id,
                'role' => GroupMember::ROLE_PRIMARY_HOST,
                'status' => GroupMember::STATUS_ACTIVE,
                'joined_at' => now(),
                'welcome_agreed_at' => now(),
            ]);

            $group->record($user, GroupEvent::TYPE_SETTINGS, 'Created the group', $group->name, $group->path());

            return $group;
        });

        return response()->json(['id' => $group->id], 201);
    }

    /**
     * DELETE /api/groups/{group}/membership: leave the group. The Primary Host can't leave; they
     * transfer the group first (Danger zone).
     */
    public function leave(Request $request, Group $group): Response
    {
        Gate::authorize('view', $group);

        $membership = $group->membershipOf($request->user());
        abort_if($membership->role === GroupMember::ROLE_PRIMARY_HOST, 409, 'Transfer the group to another Host before you leave.');

        $group->transfers()->waiting()->where('to_user_id', $request->user()->id)->update(['status' => GroupTransfer::STATUS_DECLINED, 'responded_at' => now()]);
        $this->memberships->leave($membership);

        return response()->noContent();
    }
}
