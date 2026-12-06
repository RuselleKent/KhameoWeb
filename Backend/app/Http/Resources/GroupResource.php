<?php

namespace App\Http\Resources;

use App\Models\Group;
use App\Models\GroupMember;
use App\Support\GroupViewer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One group as the app sees it (docs/api-groups.md section 1 and 2).
 * `my_role` is the signed-in user's role in this group; the app picks its tabs from it.
 * On one group (section 2) it also carries what the banner needs: your permissions, a transfer
 * waiting for you, the welcome screen when you haven't agreed to it yet, and a pending deletion.
 *
 * @mixin Group
 */
class GroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $membership = $this->relationLoaded('myMembership') ? $this->myMembership : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'tagline' => $this->tagline,
            'description' => $this->description,
            'category' => $this->category,
            'privacy' => $this->privacy,
            'kind' => $this->kind,
            'organization' => $this->organization,
            'status' => $this->status,
            'cover_url' => $this->imageUrl('cover'),
            'logo_url' => $this->imageUrl('logo'),
            'member_count' => $this->whenCounted('members', $this->members_count),
            'my_role' => $this->whenLoaded('myMembership', fn () => $this->myMembership->role),
            'primary_host' => $this->whenLoaded('primaryHostMembership', fn () => [
                'id' => $this->primaryHostMembership->user->id,
                'name' => $this->primaryHostMembership->user->name,
            ]),
            $this->mergeWhen($this->relationLoaded('transferForMe') && $membership, fn () => [
                'permissions' => $this->permissions($membership, $request),
                'transfer_for_me' => $this->transferForMe ? [
                    'id' => $this->transferForMe->id,
                    'from' => $this->transferForMe->from->name,
                    'sent_at' => $this->transferForMe->created_at->toIso8601String(),
                ] : null,
                'welcome' => $this->welcomeToShow($membership),
                'deletes_at' => $this->deletesAt()?->toIso8601String(),
            ]),
        ];
    }

    /** What the signed-in person may do here, so the app shows only the buttons that work. */
    private function permissions(GroupMember $membership, Request $request): array
    {
        $viewer = GroupViewer::for($this->resource, $request->user());

        $abilities = $this->isPublic()
            ? ['manage_slots', 'publish_activities', 'give_feedback']
            : ['approve_requests', 'post_announcements', 'create_activities', 'approve_activities', 'grade'];

        return [
            'manage' => $viewer->isPrimaryHost(),
            ...collect($abilities)->mapWithKeys(fn ($ability) => [$ability => $viewer->can($ability)])->all(),
        ];
    }

    /** The welcome screen, when it's on and this member still has to see or agree to it. */
    private function welcomeToShow(GroupMember $membership): ?array
    {
        $welcome = $this->welcomeScreen();

        if (! $welcome['enabled'] || $membership->role === GroupMember::ROLE_PRIMARY_HOST || $membership->welcome_agreed_at) {
            return null;
        }

        return $welcome;
    }
}
