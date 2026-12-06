<?php

use App\Models\Group;
use App\Models\GroupJoinRequest;
use App\Models\GroupMember;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/** A verified, onboarded account that can use the app. */
function unitsTestUser(string $name): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->forceFill(['onboarded_at' => now()])->save();

    return $user;
}

/** Puts a user in a group with a role. */
function unitsTestJoin(Group $group, User $user, string $role): void
{
    $group->members()->create([
        'user_id' => $user->id,
        'role' => $role,
        'status' => GroupMember::STATUS_ACTIVE,
        'joined_at' => now(),
    ]);
}

/** A private group with Jane as Primary Host, one Unit and one Coach. */
function hostedGroup(): array
{
    $host = unitsTestUser('Jane Cruz');
    $group = Group::create([
        'name' => 'ACLC Speech Center',
        'privacy' => Group::PRIVACY_PRIVATE,
        'kind' => Group::KIND_SCHOOL,
        'organization' => 'ACLC College of Sta. Maria',
    ]);
    unitsTestJoin($group, $host, GroupMember::ROLE_PRIMARY_HOST);

    $unit = $group->units()->create(['name' => 'BSIT 4-A']);

    $coach = unitsTestUser('Paolo Cruz');
    unitsTestJoin($group, $coach, GroupMember::ROLE_COACH);
    $unit->people()->attach($group->membershipOf($coach)->id);

    return [$group, $host, $unit, $coach];
}

it('gives every group and Unit its own invite code', function () {
    [$group, , $unit] = hostedGroup();

    expect($group->invite_code)->toMatch('/^[A-Z2-9]{4}-[A-Z2-9]{4}$/')
        ->and($unit->code)->toMatch('/^[A-Z2-9]{4}-[A-Z2-9]{4}$/')
        ->and($unit->code)->not->toBe($group->invite_code);
});

it('lists Units with their members and staff', function () {
    [$group, $host, $unit] = hostedGroup();
    $member = unitsTestUser('Aira Dela Cruz');
    unitsTestJoin($group, $member, GroupMember::ROLE_MEMBER);
    $unit->people()->attach($group->membershipOf($member)->id);

    $this->actingAs($host)
        ->getJson("/api/groups/{$group->id}/units")
        ->assertOk()
        ->assertJsonPath('units.0.name', 'BSIT 4-A')
        ->assertJsonPath('units.0.member_count', 1)
        ->assertJsonPath('units.0.coaches', ['Paolo Cruz'])
        ->assertJsonPath('archived_count', 0);
});

it('lets only the Primary Host manage Units; staff see their own', function () {
    [$group, , , $coach] = hostedGroup();

    $this->actingAs($coach)->getJson("/api/groups/{$group->id}/units")->assertOk()->assertJsonPath('units.0.name', 'BSIT 4-A');
    $this->actingAs($coach)->postJson("/api/groups/{$group->id}/units", ['name' => 'New'])->assertForbidden();
    $this->actingAs(unitsTestUser('Outsider'))->getJson("/api/groups/{$group->id}/units")->assertNotFound();
});

it('creates a Unit with a code and logs it', function () {
    [$group, $host] = hostedGroup();

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/units", ['name' => 'BSCS 4-B'])
        ->assertCreated()
        ->assertJsonPath('name', 'BSCS 4-B')
        ->assertJsonPath('status', 'active');

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/units", ['name' => 'BSIT 4-A'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('name');

    expect($group->events()->first()->action)->toBe('Created Unit');
});

it('closes and archives a Unit', function () {
    [$group, $host, $unit] = hostedGroup();

    $this->actingAs($host)->patchJson("/api/groups/{$group->id}/units/{$unit->id}", ['status' => 'archived'])->assertOk();

    $this->actingAs($host)->getJson("/api/groups/{$group->id}/units")->assertJsonCount(0, 'units')->assertJsonPath('archived_count', 1);
    $this->actingAs($host)->getJson("/api/groups/{$group->id}/units?status=archived")->assertJsonCount(1, 'units');
});

it('does not open a Unit through another group', function () {
    [$group, $host] = hostedGroup();
    [, , $otherUnit] = hostedGroup();

    $this->actingAs($host)->getJson("/api/groups/{$group->id}/units/{$otherUnit->id}")->assertNotFound();
});

it('asks to join with a Unit code, and the host approves into that Unit', function () {
    [$group, $host, $unit] = hostedGroup();
    $nina = unitsTestUser('Nina Gomez');

    $this->actingAs($nina)
        ->getJson('/api/groups/lookup?code='.strtolower($unit->code))
        ->assertOk()
        ->assertJsonPath('name', 'ACLC Speech Center')
        ->assertJsonPath('join_as', 'member')
        ->assertJsonPath('unit.name', 'BSIT 4-A')
        ->assertJsonPath('is_member', false);

    $this->actingAs($nina)->postJson('/api/groups/join', ['code' => $unit->code])->assertCreated()->assertJsonPath('status', 'requested');
    // Asking twice keeps one request.
    $this->actingAs($nina)->postJson('/api/groups/join', ['code' => $unit->code])->assertCreated();
    expect(GroupJoinRequest::count())->toBe(1);

    // Still not in the group until approved.
    $this->actingAs($nina)->getJson("/api/groups/{$group->id}")->assertNotFound();

    $request = GroupJoinRequest::first();
    $this->actingAs($host)
        ->getJson("/api/groups/{$group->id}/units/{$unit->id}")
        ->assertJsonPath('requests.0.name', 'Nina Gomez');

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/approve")
        ->assertOk()
        ->assertJsonPath('role', 'member');

    $this->actingAs($nina)->getJson("/api/groups/{$group->id}")->assertOk()->assertJsonPath('my_role', 'member');
    expect($unit->members()->count())->toBe(1);

    // Handled already.
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/decline")->assertStatus(409);
});

it('needs a role and Units to approve a staff request', function () {
    [$group, $host, $unit] = hostedGroup();
    $mark = unitsTestUser('Mark Javier');

    $this->actingAs($mark)->getJson("/api/groups/lookup?code={$group->invite_code}")->assertJsonPath('join_as', 'staff');
    $this->actingAs($mark)->postJson('/api/groups/join', ['code' => $group->invite_code])->assertCreated();
    $request = GroupJoinRequest::first();

    $this->actingAs($host)
        ->getJson("/api/groups/{$group->id}/staff-invite")
        ->assertOk()
        ->assertJsonPath('invite_code', $group->invite_code)
        ->assertJsonPath('requests.0.name', 'Mark Javier');

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/approve")
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['role', 'unit_ids']);

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/approve", ['role' => 'coach', 'unit_ids' => [$unit->id]])
        ->assertOk()
        ->assertJsonPath('role', 'coach');

    expect($unit->staff()->count())->toBe(2);
});

it('declines a request', function () {
    [$group, $host, $unit] = hostedGroup();
    $nina = unitsTestUser('Nina Gomez');
    $this->actingAs($nina)->postJson('/api/groups/join', ['code' => $unit->code]);
    $request = GroupJoinRequest::first();

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/decline")->assertNoContent();

    expect($request->fresh()->status)->toBe('declined');
    $this->actingAs($nina)->getJson("/api/groups/{$group->id}")->assertNotFound();
});

it('refuses codes of closed Units and turned-off links', function () {
    [$group, , $unit] = hostedGroup();
    $unit->update(['status' => Unit::STATUS_CLOSED]);
    $group->forceFill(['invite_link_active' => false])->save();

    $this->actingAs(unitsTestUser('Nina'))->getJson("/api/groups/lookup?code={$unit->code}")->assertNotFound();
    $this->actingAs(unitsTestUser('Mark'))->getJson("/api/groups/lookup?code={$group->invite_code}")->assertNotFound();
});

it('removes a Member from the Unit and the group', function () {
    [$group, $host, $unit] = hostedGroup();
    $member = unitsTestUser('Aira Dela Cruz');
    unitsTestJoin($group, $member, GroupMember::ROLE_MEMBER);
    $membership = $group->membershipOf($member);
    $unit->people()->attach($membership->id);

    $this->actingAs($host)->deleteJson("/api/groups/{$group->id}/units/{$unit->id}/members/{$membership->id}")->assertNoContent();

    expect($group->membershipOf($member))->toBeNull();
});

it('changes who looks after a Unit and keeps its Members', function () {
    [$group, $host, $unit, $coach] = hostedGroup();
    $member = unitsTestUser('Aira Dela Cruz');
    unitsTestJoin($group, $member, GroupMember::ROLE_MEMBER);
    $unit->people()->attach($group->membershipOf($member)->id);
    $coHost = unitsTestUser('Carlo Mendoza');
    unitsTestJoin($group, $coHost, GroupMember::ROLE_CO_HOST);

    $this->actingAs($host)
        ->putJson("/api/groups/{$group->id}/units/{$unit->id}/staff", ['member_ids' => [$group->membershipOf($coHost)->id]])
        ->assertOk()
        ->assertJsonPath('staff.0.name', 'Carlo Mendoza')
        ->assertJsonCount(1, 'staff')
        ->assertJsonCount(1, 'members');

    $this->actingAs($host)
        ->putJson("/api/groups/{$group->id}/units/{$unit->id}/staff", ['member_ids' => [$group->membershipOf($member)->id]])
        ->assertUnprocessable();
});

it('saves staff and Unit assignments for the whole group', function () {
    [$group, $host, $unit, $coach] = hostedGroup();
    $second = $group->units()->create(['name' => 'BSCS 4-B']);
    $coachMembership = $group->membershipOf($coach);

    $this->actingAs($host)
        ->putJson("/api/groups/{$group->id}/staff", ['assignments' => [['member_id' => $coachMembership->id, 'unit_ids' => [$second->id]]]])
        ->assertOk()
        ->assertJsonPath('staff.0.unit_ids', [$second->id]);
});
