<?php

namespace App\Policies;

use App\Models\Group;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Who may do what with a group (docs/api-groups.md). Laravel finds this class by its name.
 */
class GroupPolicy
{
    /**
     * Only active members can open a group. Everyone else gets 404, not 403,
     * so nobody can find out which private groups exist by guessing ids.
     */
    public function view(User $user, Group $group): Response
    {
        return $group->membershipOf($user)
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    /**
     * Running the group (invites, join requests, Units, staff): the Primary Host only.
     * Other members get 403; people outside the group still get 404.
     */
    public function manage(User $user, Group $group): Response
    {
        $membership = $group->membershipOf($user);

        if (! $membership) {
            return Response::denyAsNotFound();
        }

        return $group->isPrimaryHost($user)
            ? Response::allow()
            : Response::deny('Only the Primary Host can do this.');
    }
}