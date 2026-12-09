<?php

use App\Models\Activity;
use App\Models\ActivitySubmission;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\User;
use Database\Seeders\SampleGroupsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function rolesTestUser(string $name): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->forceFill(['onboarded_at' => now()])->save();

    return $user;
}

function rolesTestJoin(Group $group, User $user, string $role): GroupMember
{
    return $group->members()->create(['user_id' => $user->id, 'role' => $role, 'status' => GroupMember::STATUS_ACTIVE, 'joined_at' => now()]);
}

/**
 * A private group: Jane (Primary Host), Alex (Co-Host) and Paolo (Coach) in BSIT 4-A with Aira and Josh;
 * BSCS 4-B has Kyla and no staff. One locked activity for both Units with AI-scored submissions.
 */
function rolesTestGroup(): array
{
    $people = [];
    $group = Group::create(['name' => 'ACLC Speech Center', 'privacy' => 'private', 'kind' => 'school']);
    $people['host'] = rolesTestUser('Jane Cruz');
    rolesTestJoin($group, $people['host'], GroupMember::ROLE_PRIMARY_HOST);

    $a = $group->units()->create(['name' => 'BSIT 4-A']);
    $b = $group->units()->create(['name' => 'BSCS 4-B']);

    foreach (['coHost' => ['Alex Reyes', GroupMember::ROLE_CO_HOST], 'coach' => ['Paolo Cruz', GroupMember::ROLE_COACH], 'aira' => ['Aira Dela Cruz', GroupMember::ROLE_MEMBER], 'josh' => ['Joshua Bautista', GroupMember::ROLE_MEMBER]] as $key => [$name, $role]) {
        $people[$key] = rolesTestUser($name);
        $a->people()->attach(rolesTestJoin($group, $people[$key], $role)->id);
    }
    $people['kyla'] = rolesTestUser('Kyla Garcia');
    $b->people()->attach(rolesTestJoin($group, $people['kyla'], GroupMember::ROLE_MEMBER)->id);

    $activity = $group->activities()->make([
        'title' => 'Informative speech',
        'time_limit_minutes' => 5,
        'delivery_method' => 'practice',
        'questions' => ['Explain one campus rule.'],
        'criteria' => SampleGroupsSeeder::defaultCriteria(),
        'opens_at' => now()->subDays(5),
        'due_at' => now()->subDay(),
        'attempts' => 2,
    ]);
    $activity->created_by = $people['host']->id;
    $activity->save();
    $activity->units()->sync([$a->id, $b->id]);

    foreach (['aira' => $a, 'josh' => $a, 'kyla' => $b] as $key => $unit) {
        $activity->submissions()->create([
            'unit_id' => $unit->id,
            'group_member_id' => $group->membershipOf($people[$key])->id,
            'status' => ActivitySubmission::STATUS_SCORED,
            'ai_score' => 80,
            'analysis' => ['pillars' => ['content' => 80, 'delivery' => 70, 'structure' => 80, 'engagement' => 90], 'factors' => ['filler' => 55, 'pace' => 75]],
            'submitted_at' => now()->subDays(2),
        ]);
    }

    return [$group, $people, $a, $b, $activity];
}

it('shows a Co-Host only their Units, permissions and what needs them', function () {
    [$group, $people, $a] = rolesTestGroup();

    $this->actingAs($people['coHost'])->getJson("/api/groups/{$group->id}/overview")
        ->assertOk()
        ->assertJsonPath('stats.3.value', 2)
        ->assertJsonPath('permissions.0.allowed', true);

    $this->actingAs($people['coHost'])->getJson("/api/groups/{$group->id}/units")->assertJsonCount(1, 'units')->assertJsonPath('units.0.name', 'BSIT 4-A');
    $this->actingAs($people['coHost'])->getJson("/api/groups/{$group->id}/activities")->assertJsonCount(1, 'units');
    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/overview")->assertJsonPath('stats.0.value', 6);
});

it('posts announcements to the right Units and counts who saw them', function () {
    [$group, $people, $a, $b] = rolesTestGroup();

    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/announcements", ['body' => 'Due Friday.', 'unit_ids' => []])->assertUnprocessable();
    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/announcements", ['body' => 'Due Friday.', 'unit_ids' => [$b->id]])->assertUnprocessable();
    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/announcements", ['body' => 'Due Friday.', 'unit_ids' => [$a->id]])->assertCreated()->assertJsonPath('total', 2);
    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/announcements", ['body' => 'Welcome all.', 'unit_ids' => [], 'pinned' => true])->assertCreated();

    $this->actingAs($people['coach'])->postJson("/api/groups/{$group->id}/announcements", ['body' => 'Hi', 'unit_ids' => [$a->id]])->assertForbidden();

    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/announcements")->assertJsonCount(2, 'announcements')->assertJsonPath('can_post', false);
    $this->actingAs($people['kyla'])->getJson("/api/groups/{$group->id}/announcements")->assertJsonCount(1, 'announcements');

    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/announcements")
        ->assertJsonPath('announcements.0.pinned', true)
        ->assertJsonPath('announcements.0.seen', 2)
        ->assertJsonPath('announcements.0.total', 3);
});

it('lets a Coach grade their Units, then the host publish once all are graded', function () {
    [$group, $people, $a, $b, $activity] = rolesTestGroup();

    $queue = $this->actingAs($people['coach'])->getJson("/api/groups/{$group->id}/review-queue")->assertOk()->json('queue');
    expect($queue)->toHaveCount(2);

    $first = $queue[0]['id'];
    $this->actingAs($people['coach'])->getJson("/api/groups/{$group->id}/submissions/{$first}")
        ->assertOk()
        ->assertJsonPath('criteria.0.ai', 80)
        ->assertJsonPath('criteria.4.custom', true);

    // The custom criterion has no AI draft, so it needs a score before submitting.
    $this->actingAs($people['coach'])->putJson("/api/groups/{$group->id}/submissions/{$first}/grade", ['scores' => [], 'notes' => [], 'feedback' => 'Good', 'submit' => true])->assertUnprocessable();

    foreach ($queue as $row) {
        $this->actingAs($people['coach'])->putJson("/api/groups/{$group->id}/submissions/{$row['id']}/grade", [
            'scores' => ['content' => 90, 'visual-aids' => 100], 'notes' => [['time' => 5, 'text' => 'Nice hook']], 'feedback' => 'Strong opening.', 'submit' => true,
        ])->assertOk();
    }

    $kyla = ActivitySubmission::where('unit_id', $b->id)->first();
    $this->actingAs($people['coach'])->getJson("/api/groups/{$group->id}/submissions/{$kyla->id}")->assertForbidden();

    // 30×90 + 20×70 + 25×80 + 15×90 + 10×100 = 8450 → 85
    expect(ActivitySubmission::find($first)->final_score)->toBe(85);

    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities/{$activity->id}/units/{$b->id}/publish")->assertStatus(409);
    $this->actingAs($people['host'])->postJson("/api/groups/{$group->id}/activities/publish-ready")->assertJsonPath('published', 1);

    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/activities/{$activity->id}")
        ->assertOk()
        ->assertJsonPath('submission.final_score', 85)
        ->assertJsonPath('submission.feedback', 'Strong opening.');
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/leaderboard")->assertJsonPath('boards.0.rows.0.score', 85);
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/my-progress")->assertJsonPath('rows.0.final', 85)->assertJsonPath('factors.0.score', 55);
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/my-unit")->assertJsonPath('coach_feedback.text', 'Strong opening.');
});

it('sends a Coach’s activity for approval, and a Co-Host approves it', function () {
    [$group, $people, $a] = rolesTestGroup();
    $form = [
        'title' => 'Panel Q&A', 'instructions' => null, 'time_limit_minutes' => 5, 'unit_ids' => [$a->id],
        'criteria' => SampleGroupsSeeder::defaultCriteria(), 'delivery_method' => 'practice', 'questions' => ['Why?'],
        'topic' => 'Thesis', 'release' => 'now', 'due_at' => now()->addDays(3)->toIso8601String(), 'attempts' => 1,
        'notify' => [], 'save_as_template' => true,
    ];

    $id = $this->actingAs($people['coach'])->postJson("/api/groups/{$group->id}/activities", $form)->assertCreated()->assertJsonPath('state', 'pending')->json('id');
    expect($group->activityTemplates()->count())->toBe(0);

    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/activities")->assertJsonCount(1, 'activities');
    $this->actingAs($people['host'])->getJson("/api/groups/{$group->id}/overview")->assertJsonPath('attention.1.id', 'approvals');

    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/activities/{$id}/approve")->assertOk()->assertJsonPath('state', 'open');
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/activities")->assertJsonCount(2, 'activities');
});

it('keeps Members out of staff pages and lets them leave', function () {
    [$group, $people] = rolesTestGroup();

    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/review-queue")->assertForbidden();
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/analytics")->assertForbidden();
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}/units")->assertForbidden();
    $this->actingAs($people['coach'])->getJson("/api/groups/{$group->id}/analytics")->assertOk()->assertJsonPath('scope', 'units');
    $this->actingAs($people['aira'])->deleteJson("/api/groups/{$group->id}/membership")->assertNoContent();
    $this->actingAs($people['aira'])->getJson("/api/groups/{$group->id}")->assertNotFound();
});

it('lists the Co-Host’s Unit members and lets them approve their join requests', function () {
    [$group, $people, $a, $b] = rolesTestGroup();
    $request = $group->joinRequests()->create(['user_id' => rolesTestUser('Nina Gomez')->id, 'unit_id' => $a->id, 'status' => 'pending']);
    $other = $group->joinRequests()->create(['user_id' => rolesTestUser('Leo Santiago')->id, 'unit_id' => $b->id, 'status' => 'pending']);

    $this->actingAs($people['coHost'])->getJson("/api/groups/{$group->id}/members")->assertJsonPath('units.0.requests.0.name', 'Nina Gomez')->assertJsonPath('can_approve', true);
    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/join-requests/{$other->id}/approve")->assertForbidden();
    $this->actingAs($people['coHost'])->postJson("/api/groups/{$group->id}/join-requests/{$request->id}/approve")->assertOk();
    $this->actingAs($people['coach'])->postJson("/api/groups/{$group->id}/join-requests/{$other->id}/decline")->assertForbidden();
});
