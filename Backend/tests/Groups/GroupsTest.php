<?php

use App\Models\Group;
use App\Models\GroupMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function appUser(string $name = 'Jane Cruz'): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->forceFill(['onboarded_at' => now()])->save();

    return $user;
}

function makeGroup(string $name, string $privacy = Group::PRIVACY_PRIVATE): Group
{
    return Group::create([
        'name' => $name,
        'privacy' => $privacy,
        'kind' => Group::KIND_SCHOOL,
        'organization' => 'ACLC College of Sta. Maria',
    ]);
}

function addTo(Group $group, User $user, string $role, string $status = GroupMember::STATUS_ACTIVE, ?string $joinedAt = null): void
{
    $group->members()->create([
        'user_id' => $user->id,
        'role' => $role,
        'status' => $status,
        'joined_at' => $joinedAt ?? now(),
    ]);
}

it('refuses signed-out visitors', function () {
    $this->getJson('/api/groups')->assertUnauthorized();
    $this->getJson('/api/groups/1')->assertUnauthorized();
});

it('lists only the user’s own groups, with their role and the active member count', function () {
    $jane = appUser();
    $speech = makeGroup('ACLC Speech Center');
    addTo($speech, $jane, GroupMember::ROLE_PRIMARY_HOST, joinedAt: '2026-10-01');
    addTo($speech, appUser('Carlo'), GroupMember::ROLE_CO_HOST);
    addTo($speech, appUser('Suspended'), GroupMember::ROLE_MEMBER, GroupMember::STATUS_SUSPENDED);

    $debate = makeGroup('ACLC Debate Society');
    addTo($debate, $jane, GroupMember::ROLE_MEMBER, joinedAt: '2026-11-01');

    makeGroup('Someone else’s group');

    $this->actingAs($jane)
        ->getJson('/api/groups')
        ->assertOk()
        ->assertJsonCount(2, 'groups')
        // Most recently joined first.
        ->assertJsonPath('groups.0.name', 'ACLC Debate Society')
        ->assertJsonPath('groups.0.my_role', 'member')
        ->assertJsonPath('groups.1.name', 'ACLC Speech Center')
        ->assertJsonPath('groups.1.my_role', 'primary_host')
        ->assertJsonPath('groups.1.privacy', 'private')
        ->assertJsonPath('groups.1.member_count', 2);
});

it('hides groups where the user is suspended', function () {
    $jane = appUser();
    addTo(makeGroup('ACLC Speech Center'), $jane, GroupMember::ROLE_MEMBER, GroupMember::STATUS_SUSPENDED);

    $this->actingAs($jane)->getJson('/api/groups')->assertOk()->assertExactJson(['groups' => []]);
});

it('shows one group with its Primary Host and the user’s role', function () {
    $jane = appUser('Jane Cruz');
    $speech = makeGroup('ACLC Speech Center');
    addTo($speech, $jane, GroupMember::ROLE_PRIMARY_HOST);
    addTo($speech, appUser('Carlo'), GroupMember::ROLE_COACH);

    $this->actingAs($jane)
        ->getJson("/api/groups/{$speech->id}")
        ->assertOk()
        ->assertJsonPath('id', $speech->id)
        ->assertJsonPath('name', 'ACLC Speech Center')
        ->assertJsonPath('kind', 'school')
        ->assertJsonPath('organization', 'ACLC College of Sta. Maria')
        ->assertJsonPath('member_count', 2)
        ->assertJsonPath('my_role', 'primary_host')
        ->assertJsonPath('primary_host.name', 'Jane Cruz');
});

it('answers 404 to people who are not in the group, so private groups stay hidden', function () {
    $speech = makeGroup('ACLC Speech Center');
    addTo($speech, appUser(), GroupMember::ROLE_PRIMARY_HOST);

    $this->actingAs(appUser('Outsider'))->getJson("/api/groups/{$speech->id}")->assertNotFound();
});

it('answers 404 to suspended members', function () {
    $speech = makeGroup('ACLC Speech Center');
    $suspended = appUser('Suspended');
    addTo($speech, $suspended, GroupMember::ROLE_MEMBER, GroupMember::STATUS_SUSPENDED);

    $this->actingAs($suspended)->getJson("/api/groups/{$speech->id}")->assertNotFound();
});

it('answers 404 for ids that are not numbers', function () {
    $this->actingAs(appUser())->getJson('/api/groups/aclc-speech-center')->assertNotFound();
});

it('fills Home’s Groups easy access from the same memberships', function () {
    $jane = appUser();
    addTo(makeGroup('ACLC Speech Center'), $jane, GroupMember::ROLE_PRIMARY_HOST);

    $this->actingAs($jane)
        ->getJson('/api/home')
        ->assertOk()
        ->assertJsonCount(1, 'groups')
        ->assertJsonPath('groups.0.name', 'ACLC Speech Center')
        ->assertJsonPath('groups.0.my_role', 'primary_host')
        ->assertJsonPath('groups.0.member_count', 1);
});