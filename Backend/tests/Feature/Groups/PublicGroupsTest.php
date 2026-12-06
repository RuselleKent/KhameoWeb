<?php

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function publicTestUser(string $name): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->forceFill(['onboarded_at' => now()])->save();

    return $user;
}

/** A public group: Paolo (Primary Host), Andrea (Co-Host), Bea (Coach) and four Members (so 3 slots max). */
function publicTestGroup(): array
{
    $group = Group::create(['name' => 'Sta. Maria Open Mic', 'privacy' => 'public', 'kind' => 'community']);
    $people = [];
    foreach (['host' => ['Paolo Cruz', 'primary_host'], 'coHost' => ['Andrea Lim', 'co_host'], 'coach' => ['Bea Santos', 'coach'], 'lisa' => ['Lisa Gonzales', 'member'], 'mark' => ['Mark Lim', 'member'], 'gab' => ['Gab Alonzo', 'member'], 'mae' => ['Mae Torres', 'member']] as $key => [$name, $role]) {
        $people[$key] = publicTestUser($name);
        $group->members()->create(['user_id' => $people[$key]->id, 'role' => $role, 'status' => 'active', 'joined_at' => now()->subDays(10)]);
    }

    return [$group, $people];
}

function publicTestForm(array $changes = []): array
{
    return array_replace([
        'title' => 'Storytelling Night',
        'questions' => ['Tell us about a small habit that changed your week.'],
        'think_seconds' => 15,
        'answer_seconds' => 120,
        'attempts' => 2,
        'slot_count' => 2,
        'waitlist_enabled' => true,
        'due_at' => now()->addDays(3)->toIso8601String(),
        'send' => true,
    ], $changes);
}

it('sends a Coach’s activity to the Hosts, who publish it', function () {
    [$group, $people] = publicTestGroup();

    $id = $this->actingAs($people['coach'])->postJson("/api/groups/{$group->id}/activities", publicTestForm())->assertCreated()->assertJsonPath('state', 'pending')->json('id');
    $this->actingAs($people['lisa'])->getJson("/api/groups/{$group->id}/activities")->assertJsonCount(0, 'activities');
    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/overview")->assertJsonPath('attention.0.to', "activities/{$id}/review");

    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/activities/{$id}/approve", ['note' => 'Looks good'])->assertOk()->assertJsonPath('state', 'open');
    $this->actingAs($people['lisa'])->getJson("/api/groups/{$group->id}/activities")->assertJsonPath('activities.0.type', 'Question · 1 prompt');
});

it('refuses more slots than half the group', function () {
    [$group, $people] = publicTestGroup();

    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities", publicTestForm(['slot_count' => 4]))->assertUnprocessable()->assertJsonValidationErrors('slot_count');
});

it('gives slots in order, keeps a waitlist, and moves people up when a slot frees', function () {
    [$group, $people] = publicTestGroup();
    $id = $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities", publicTestForm())->json('id');

    $this->actingAs($people['lisa'])->postJson("/api/groups/{$group->id}/activities/{$id}/join")->assertCreated()->assertJsonPath('my.slot_number', 1);
    $this->actingAs($people['mark'])->postJson("/api/groups/{$group->id}/activities/{$id}/join")->assertJsonPath('my.slot_number', 2);
    $this->actingAs($people['gab'])->postJson("/api/groups/{$group->id}/activities/{$id}/join")->assertJsonPath('my.waiting_position', 1);

    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities/{$id}/slots/1/release")
        ->assertOk()
        ->assertJsonPath('slots.0.member.name', 'Gab Alonzo')
        ->assertJsonCount(0, 'waitlist');

    $this->actingAs($people['mae'])->postJson("/api/groups/{$group->id}/activities/{$id}/join")->assertJsonPath('my.waiting_position', 1);
    $this->actingAs($people['host'])->putJson("/api/groups/{$group->id}/activities/{$id}/slots", ['count' => 3])->assertOk()->assertJsonPath('slots.2.member.name', 'Mae Torres');
    $this->actingAs($people['coach'])->postJson("/api/groups/{$group->id}/activities/{$id}/slots/1/release")->assertForbidden();
});

it('publishes to the Feed, where members clap and read their own feedback', function () {
    [$group, $people] = publicTestGroup();
    $id = $this->actingAs($people['coach'])->postJson("/api/groups/{$group->id}/activities", publicTestForm())->json('id');
    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities/{$id}/approve");
    $this->actingAs($people['lisa'])->postJson("/api/groups/{$group->id}/activities/{$id}/join");

    $activity = Activity::find($id);
    $submission = $activity->submissions()->create([
        'group_member_id' => $group->membershipOf($people['lisa'])->id,
        'status' => ActivitySubmission::STATUS_SCORED,
        'analysis' => ['duration_seconds' => 240],
        'submitted_at' => now(),
    ]);

    $this->actingAs($people['coach'])->getJson("/api/groups/{$group->id}/feedback-queue")->assertJsonPath('rows.0.member', 'Lisa Gonzales');
    $this->actingAs($people['coach'])->putJson("/api/groups/{$group->id}/submissions/{$submission->id}/feedback", ['text' => 'Slow down at the turn.'])->assertOk();

    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities/{$id}/publish-results")->assertStatus(409);
    $activity->forceFill(['due_at' => now()->subMinute()])->save();
    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities/{$id}/publish-results")->assertOk()->assertJsonPath('state', 'published');

    $this->actingAs($people['mark'])->postJson("/api/groups/{$group->id}/feed/{$submission->id}/clap")->assertJsonPath('claps', 1);
    $this->actingAs($people['mark'])->getJson("/api/groups/{$group->id}/feed")->assertJsonPath('posts.0.clapped', true)->assertJsonPath('posts.0.slot', 1);
    $this->actingAs($people['mark'])->getJson("/api/groups/{$group->id}/my-submissions/{$submission->id}")->assertNotFound();
    $this->actingAs($people['lisa'])->getJson("/api/groups/{$group->id}/my-submissions/{$submission->id}")->assertJsonPath('feedback.text', 'Slow down at the turn.');
});

it('lets the Primary Host filter members, change roles, suspend and remove', function () {
    [$group, $people] = publicTestGroup();
    $lisa = $group->membershipOf($people['lisa']);

    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/members?role=member&search=lisa")->assertJsonPath('total', 1)->assertJsonPath('rows.0.email', $people['lisa']->email);
    $this->actingAs($people['coHost'])->getJson("/api/groups/{$group->id}/members")->assertJsonPath('rows.0.email', null)->assertJsonPath('can_manage', false);

    $this->actingAs($people['host'])->patchJson("/api/groups/{$group->id}/members/{$lisa->id}", ['role' => 'coach'])->assertJsonPath('role', 'coach');
    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/members/{$lisa->id}/suspend")->assertJsonPath('status', 'Suspended');
    $this->actingAs($people['coHost'])->deleteJson("/api/groups/{$group->id}/members/{$lisa->id}")->assertForbidden();
    $this->actingAs($people['host'])->deleteJson("/api/groups/{$group->id}/members/{$lisa->id}")->assertNoContent();

    expect(GroupMember::find($lisa->id))->toBeNull();
});

it('lists public join requests with their message for the Primary Host', function () {
    [$group, $people] = publicTestGroup();
    $this->actingAs(publicTestUser('Carla Diaz'))->postJson('/api/groups/join', ['code' => $group->invite_code, 'message' => 'I want stage time.']);

    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/join-requests")->assertJsonPath('requests.0.message', 'I want stage time.');
    $this->actingAs($people['coHost'])->getJson("/api/groups/{$group->id}/join-requests")->assertForbidden();
    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/analytics")->assertOk()->assertJsonPath('stats.0.label', 'Active members');
});
