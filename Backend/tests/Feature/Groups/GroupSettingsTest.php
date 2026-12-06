<?php

use App\Models\Group;
use App\Models\GroupMember;
use App\Models\GroupTransfer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function settingsTestUser(string $name, bool $verifiedHost = false): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->forceFill(['onboarded_at' => now(), 'host_status' => $verifiedHost ? User::HOST_VERIFIED : User::HOST_NONE])->save();

    return $user;
}

function settingsTestJoin(Group $group, User $user, string $role): GroupMember
{
    return $group->members()->create(['user_id' => $user->id, 'role' => $role, 'status' => GroupMember::STATUS_ACTIVE, 'joined_at' => now()]);
}

/** A private group with Jane as Primary Host and Alex (a verified Host) as Co-Host. */
function settingsGroup(string $privacy = Group::PRIVACY_PRIVATE): array
{
    $host = settingsTestUser('Jane Cruz', true);
    $group = Group::create(['name' => 'ACLC Speech Center', 'privacy' => $privacy, 'kind' => Group::KIND_SCHOOL, 'organization' => 'ACLC']);
    settingsTestJoin($group, $host, GroupMember::ROLE_PRIMARY_HOST);
    $coHost = settingsTestUser('Alex Reyes', true);
    settingsTestJoin($group, $coHost, GroupMember::ROLE_CO_HOST);

    return [$group, $host, $coHost];
}

it('lets a verified Host create a group and become its Primary Host', function () {
    $host = settingsTestUser('Jane Cruz', true);

    $id = $this->actingAs($host)->postJson('/api/groups', [
        'name' => 'Sta. Maria Open Mic',
        'description' => 'Open speaking nights for anyone in Sta. Maria.',
        'category' => 'Public speaking',
        'privacy' => 'public',
        'kind' => 'community',
    ])->assertCreated()->json('id');

    $this->actingAs($host)->getJson("/api/groups/{$id}")
        ->assertOk()
        ->assertJsonPath('my_role', 'primary_host')
        ->assertJsonPath('permissions.manage', true);
});

it('refuses group creation from accounts that aren’t verified Hosts', function () {
    $this->actingAs(settingsTestUser('New Person'))->postJson('/api/groups', [
        'name' => 'My group',
        'description' => 'A group for practising speeches together.',
        'category' => 'Public speaking',
        'privacy' => 'private',
        'kind' => 'community',
    ])->assertForbidden();
});

it('saves the group profile with a cover and serves it to members only', function () {
    Storage::fake('local');
    [$group, $host, $coHost] = settingsGroup();

    $profile = $this->actingAs($host)->post("/api/groups/{$group->id}/profile", [
        'name' => 'ACLC Speech Club',
        'tagline' => 'Practice every week.',
        'description' => 'Speeches and debate.',
        'category' => 'Debate',
        'cover' => UploadedFile::fake()->image('cover.jpg', 1600, 400),
    ], ['Accept' => 'application/json'])->assertOk()->json();

    expect($profile['name'])->toBe('ACLC Speech Club')
        ->and($profile['updated_by'])->toBe('Jane Cruz')
        ->and($profile['cover_url'])->toStartWith("/api/groups/{$group->id}/images/cover");

    $this->actingAs($coHost)->get("/api/groups/{$group->id}/images/cover")->assertOk();
    $this->actingAs(settingsTestUser('Outsider'))->get("/api/groups/{$group->id}/images/cover")->assertNotFound();
    $this->actingAs($coHost)->postJson("/api/groups/{$group->id}/profile", ['name' => 'X', 'category' => 'Debate'])->assertForbidden();
});

it('shows the welcome screen until a member agrees, and again when the rules change', function () {
    [$group, $host, $coHost] = settingsGroup();
    $welcome = ['enabled' => true, 'title' => 'Welcome', 'message' => 'Hi', 'rules' => [['id' => 'r1', 'text' => 'Be kind.']], 'mustAgree' => true, 'reagreeOnChange' => true];

    $this->actingAs($host)->putJson("/api/groups/{$group->id}/welcome", $welcome)->assertOk()->assertJsonPath('title', 'Welcome');

    $this->actingAs($coHost)->getJson("/api/groups/{$group->id}")->assertJsonPath('welcome.title', 'Welcome');
    $this->actingAs($coHost)->postJson("/api/groups/{$group->id}/welcome/agree")->assertNoContent();
    $this->actingAs($coHost)->getJson("/api/groups/{$group->id}")->assertJsonPath('welcome', null);

    $welcome['rules'][] = ['id' => 'r2', 'text' => 'Be on time.'];
    $this->actingAs($host)->putJson("/api/groups/{$group->id}/welcome", $welcome)->assertOk();
    $this->actingAs($coHost)->getJson("/api/groups/{$group->id}")->assertJsonPath('welcome.rules.1.text', 'Be on time.');
});

it('changes access rules and Co-Host permissions', function () {
    [$group, $host, $coHost] = settingsGroup();

    $this->actingAs($coHost)->getJson("/api/groups/{$group->id}")->assertJsonPath('permissions.post_announcements', true);

    $this->actingAs($host)->patchJson("/api/groups/{$group->id}/access", ['rules' => ['co_host_post_announcements' => false]])
        ->assertOk()
        ->assertJsonPath('rules.co_host_post_announcements', false)
        ->assertJsonPath('rules.unit_links_need_approval', true);

    $this->actingAs($coHost)->getJson("/api/groups/{$group->id}")->assertJsonPath('permissions.post_announcements', false);

    // A public group's rule doesn't exist in a private group.
    $this->actingAs($host)->patchJson("/api/groups/{$group->id}/access", ['rules' => ['default_slots' => false]])->assertUnprocessable();
});

it('replaces and turns off the invite link', function () {
    [$group, $host] = settingsGroup();
    $old = $group->invite_code;

    $new = $this->actingAs($host)->postJson("/api/groups/{$group->id}/staff-link")->assertOk()->json('staff_link.code');
    expect($new)->not->toBe($old);

    $this->actingAs($host)->patchJson("/api/groups/{$group->id}/staff-link", ['active' => false])->assertJsonPath('staff_link.active', false);
    $this->actingAs(settingsTestUser('Someone'))->getJson('/api/groups/lookup?code='.$new)->assertNotFound();
});

it('asks to delete the group and cancels it', function () {
    [$group, $host] = settingsGroup();

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/deletion")->assertOk()->assertJsonPath('deletion.deletes_at', fn ($at) => $at !== null);
    $this->actingAs($host)->deleteJson("/api/groups/{$group->id}/deletion")->assertOk()->assertJsonPath('deletion', null);
});

it('deletes groups whose 14-day wait has ended', function () {
    [$group] = settingsGroup();
    $group->forceFill(['deletion_requested_at' => now()->subDays(15)])->save();

    $this->artisan('groups:delete-requested')->assertSuccessful();

    expect(Group::find($group->id))->toBeNull();
});

it('transfers ownership once the new Host accepts', function () {
    [$group, $host, $coHost] = settingsGroup();

    $danger = $this->actingAs($host)->postJson("/api/groups/{$group->id}/transfers", [
        'host_id' => $coHost->id,
        'my_role' => 'co_host',
        'confirm_name' => 'ACLC Speech Center',
    ])->assertCreated()->json();
    expect($danger['candidates'][0]['name'])->toBe('Alex Reyes');

    $transferId = $this->actingAs($coHost)->getJson("/api/groups/{$group->id}")->json('transfer_for_me.id');
    $this->actingAs($coHost)->postJson("/api/groups/{$group->id}/transfers/{$transferId}/accept")->assertNoContent();

    expect($group->membershipOf($coHost)->role)->toBe(GroupMember::ROLE_PRIMARY_HOST)
        ->and($group->membershipOf($host)->role)->toBe(GroupMember::ROLE_CO_HOST)
        ->and(GroupTransfer::find($transferId)->status)->toBe('accepted');
});

it('needs the exact group name to transfer', function () {
    [$group, $host, $coHost] = settingsGroup();

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/transfers", [
        'host_id' => $coHost->id,
        'my_role' => 'leave',
        'confirm_name' => 'aclc speech',
    ])->assertUnprocessable()->assertJsonValidationErrors('confirm_name');
});

it('filters the history and lists who appears in it', function () {
    [$group, $host] = settingsGroup();
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/staff-link");
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/deletion");

    $this->actingAs($host)->getJson("/api/groups/{$group->id}/history?type=settings")
        ->assertOk()
        ->assertJsonPath('total', 2)
        ->assertJsonPath('events.0.actor', 'Jane Cruz')
        ->assertJsonPath('actors', ['Jane Cruz']);

    $this->actingAs($host)->getJson("/api/groups/{$group->id}/settings/summary")->assertJsonPath('history_count', 2);
});

it('lets members leave, but not the Primary Host', function () {
    [$group, $host, $coHost] = settingsGroup();

    $this->actingAs($host)->deleteJson("/api/groups/{$group->id}/membership")->assertStatus(409);
    $this->actingAs($coHost)->deleteJson("/api/groups/{$group->id}/membership")->assertNoContent();

    expect($group->membershipOf($coHost))->toBeNull();
});

it('lets people into a Unit right away when Unit links don’t need approval', function () {
    [$group, $host] = settingsGroup();
    $unit = $group->units()->create(['name' => 'BSIT 4-A']);
    $group->forceFill(['settings' => ['unit_links_need_approval' => false]])->save();

    $student = settingsTestUser('Aira Dela Cruz');
    $this->actingAs($student)->postJson('/api/groups/join', ['code' => $unit->code])->assertCreated()->assertJsonPath('status', 'member');

    expect($group->membershipOf($student)->role)->toBe(GroupMember::ROLE_MEMBER);
});

it('makes public-group invite link requests into Member requests', function () {
    [$group, $host] = settingsGroup(Group::PRIVACY_PUBLIC);
    $person = settingsTestUser('Carla Diaz');

    $this->actingAs($person)->getJson('/api/groups/lookup?code='.$group->invite_code)->assertJsonPath('join_as', 'member');
    $this->actingAs($person)->postJson('/api/groups/join', ['code' => $group->invite_code, 'message' => 'Hello!'])->assertCreated();

    $request = $group->joinRequests()->first();
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/approve")->assertOk()->assertJsonPath('role', 'member');
});
