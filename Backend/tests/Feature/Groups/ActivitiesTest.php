<?php

use App\Models\Activity;
use App\Models\Group;
use App\Models\GroupMember;
use App\Models\User;
use Database\Seeders\SampleGroupsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function activitiesTestUser(string $name): User
{
    $user = User::factory()->create(['name' => $name]);
    $user->forceFill(['onboarded_at' => now()])->save();

    return $user;
}

function activitiesTestJoin(Group $group, User $user, string $role): GroupMember
{
    return $group->members()->create([
        'user_id' => $user->id,
        'role' => $role,
        'status' => GroupMember::STATUS_ACTIVE,
        'joined_at' => now(),
    ]);
}

/** Jane hosts a private group with one Unit of two Members and a Coach. */
function activitiesTestGroup(): array
{
    $host = activitiesTestUser('Jane Cruz');
    $group = Group::create(['name' => 'ACLC Speech Center', 'privacy' => 'private', 'kind' => 'school']);
    activitiesTestJoin($group, $host, GroupMember::ROLE_PRIMARY_HOST);

    $unit = $group->units()->create(['name' => 'BSIT 4-A']);

    foreach (['Aira Dela Cruz', 'Joshua Bautista'] as $name) {
        $unit->people()->attach(activitiesTestJoin($group, activitiesTestUser($name), GroupMember::ROLE_MEMBER)->id);
    }

    $coach = activitiesTestUser('Paolo Cruz');
    $unit->people()->attach(activitiesTestJoin($group, $coach, GroupMember::ROLE_COACH)->id);

    return [$group, $host, $unit, $coach];
}

/** A valid "New activity" form: a practice round given to $unitId. */
function activitiesTestForm(int $unitId, array $changes = []): array
{
    return array_replace([
        'title' => 'Persuasive speech',
        'instructions' => 'Five minutes on a campus issue.',
        'time_limit_minutes' => 5,
        'unit_ids' => [$unitId],
        'criteria' => SampleGroupsSeeder::defaultCriteria(),
        'delivery_method' => 'practice',
        'questions' => ['What would you change about our campus?'],
        'topic' => 'Campus life',
        'release' => 'now',
        'due_at' => now()->addDays(3)->toIso8601String(),
        'attempts' => 2,
        'notify' => ['1 hour before'],
        'save_as_template' => false,
    ], $changes);
}

it('creates an activity that opens right away, and lists it', function () {
    [$group, $host, $unit] = activitiesTestGroup();

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id))
        ->assertCreated()
        ->assertJsonPath('state', 'open');

    $this->actingAs($host)
        ->getJson("/api/groups/{$group->id}/activities")
        ->assertOk()
        ->assertJsonPath('activities.0.title', 'Persuasive speech')
        ->assertJsonPath('activities.0.state', 'open')
        ->assertJsonPath('activities.0.type', 'Practice question')
        ->assertJsonPath('activities.0.expected', 2)
        ->assertJsonPath('activities.0.submitted', 0)
        ->assertJsonPath('units.0.open_activities', 1);

    expect($group->events()->first()->action)->toBe('Published');
});

it('schedules a release and saves a template', function () {
    [$group, $host, $unit] = activitiesTestGroup();

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id, [
            'release' => 'scheduled',
            'opens_at' => now()->addDay()->toIso8601String(),
            'save_as_template' => true,
        ]))
        ->assertCreated()
        ->assertJsonPath('state', 'scheduled');

    $setup = $this->actingAs($host)->getJson("/api/groups/{$group->id}/activity-setup")->assertOk()
        ->assertJsonPath('units.0.name', 'BSIT 4-A')
        ->assertJsonPath('units.0.member_count', 2)
        ->assertJsonPath('templates.0.title', 'Persuasive speech');

    $this->actingAs($host)
        ->getJson("/api/groups/{$group->id}/activity-templates/{$setup->json('templates.0.id')}")
        ->assertOk()
        ->assertJsonPath('setup.delivery_method', 'practice');
});

it('checks the criteria, the Units and the material', function () {
    [$group, $host, $unit] = activitiesTestGroup();
    [, , $otherUnit] = activitiesTestGroup();

    $criteria = SampleGroupsSeeder::defaultCriteria();
    $criteria['custom'][0]['weight'] = 20;

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($otherUnit->id, [
            'criteria' => $criteria,
            'delivery_method' => 'guided',
            'delivery_goal' => 'visual',
            'material_provider' => 'host',
        ]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['unit_ids.0', 'material_id']);

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id, ['criteria' => $criteria]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('criteria');
});

it('uploads slides and counts them', function () {
    Storage::fake('local');
    [$group, $host, $unit] = activitiesTestGroup();

    // A tiny .pptx: a zip with three slide files.
    $path = tempnam(sys_get_temp_dir(), 'deck');
    $zip = new ZipArchive;
    $zip->open($path, ZipArchive::OVERWRITE);
    foreach ([1, 2, 3] as $slide) {
        $zip->addFromString("ppt/slides/slide{$slide}.xml", '<p:sld/>');
    }
    $zip->close();

    $upload = new UploadedFile($path, 'Defense.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', null, true);

    $material = $this->actingAs($host)
        ->post("/api/groups/{$group->id}/activity-materials", ['file' => $upload], ['Accept' => 'application/json'])
        ->assertCreated()
        ->assertJsonPath('name', 'Defense.pptx')
        ->assertJsonPath('slides', 3);

    $this->actingAs($host)
        ->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id, [
            'delivery_method' => 'guided',
            'delivery_goal' => 'visual',
            'material_provider' => 'host',
            'material_id' => $material->json('id'),
            'sections' => [['title' => 'Introduction', 'from' => 1, 'to' => 3, 'minutes' => 5]],
            'questions' => null,
        ]))
        ->assertCreated();

    $activity = Activity::first();
    $this->actingAs($host)
        ->getJson("/api/groups/{$group->id}/activities/{$activity->id}")
        ->assertOk()
        ->assertJsonPath('material.slides', 3)
        ->assertJsonPath('sections.0.title', 'Introduction')
        ->assertJsonPath('units.0.members.0.name', 'Aira Dela Cruz');
});

it('edits only before it opens', function () {
    [$group, $host, $unit] = activitiesTestGroup();
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id, [
        'release' => 'scheduled',
        'opens_at' => now()->addDay()->toIso8601String(),
    ]));
    $activity = Activity::first();

    $this->actingAs($host)
        ->putJson("/api/groups/{$group->id}/activities/{$activity->id}", activitiesTestForm($unit->id, ['title' => 'Renamed']))
        ->assertOk()
        ->assertJsonPath('state', 'open');

    expect($activity->fresh()->title)->toBe('Renamed');

    $this->actingAs($host)
        ->putJson("/api/groups/{$group->id}/activities/{$activity->id}", activitiesTestForm($unit->id))
        ->assertStatus(409);
});

it('closes early, cancels, and publishes results per Unit', function () {
    [$group, $host, $unit] = activitiesTestGroup();
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id));
    $activity = Activity::first();

    // Not locked yet.
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/units/{$unit->id}/publish")->assertStatus(409);

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/close")->assertNoContent();
    expect($activity->fresh()->state())->toBe('locked');

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/units/{$unit->id}/publish")->assertNoContent();
    expect($activity->fresh()->state())->toBe('published');

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/cancel")->assertStatus(409);
});

it('cancels an open activity', function () {
    [$group, $host, $unit] = activitiesTestGroup();
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id));
    $activity = Activity::first();

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/cancel")->assertNoContent();

    expect($activity->fresh()->state())->toBe('cancelled');
});

it('shows a Unit its activities and the leaderboard from published results', function () {
    [$group, $host, $unit] = activitiesTestGroup();
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id));
    $activity = Activity::first();

    foreach ($unit->members()->get() as $index => $member) {
        $activity->submissions()->create([
            'unit_id' => $unit->id,
            'group_member_id' => $member->id,
            'status' => 'scored',
            'ai_score' => 80,
            'final_score' => 90 - $index * 10,
            'submitted_at' => now(),
        ]);
    }

    $this->actingAs($host)->getJson("/api/groups/{$group->id}/units/{$unit->id}")
        ->assertJsonPath('activities.0.submitted', 2)
        ->assertJsonCount(0, 'leaderboard');

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/close");
    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities/{$activity->id}/units/{$unit->id}/publish");

    $this->actingAs($host)->getJson("/api/groups/{$group->id}/units/{$unit->id}")
        ->assertJsonPath('leaderboard.0.average', 90)
        ->assertJsonPath('leaderboard.0.rank', 1)
        ->assertJsonPath('leaderboard.1.average', 80)
        ->assertJsonPath('members.0.done', 1);
});

it('shows a Coach only their own Units’ activities and hides the group from outsiders', function () {
    [$group, , , $coach] = activitiesTestGroup();

    $this->actingAs($coach)->getJson("/api/groups/{$group->id}/activities")->assertOk();
    $this->actingAs($coach)->postJson("/api/groups/{$group->id}/activities/publish-ready")->assertForbidden();
    $this->actingAs(activitiesTestUser('Outsider'))->getJson("/api/groups/{$group->id}/activities")->assertNotFound();
});

it('saves dates in UTC whatever offset the form sends', function () {
    [$group, $host, $unit] = activitiesTestGroup();
    $due = now('Asia/Manila')->addDays(2)->setTime(23, 59);

    $this->actingAs($host)->postJson("/api/groups/{$group->id}/activities", activitiesTestForm($unit->id, ['due_at' => $due->toIso8601String()]));

    expect(Activity::first()->due_at->equalTo($due))->toBeTrue()
        ->and(Activity::first()->due_at->setTimezone('Asia/Manila')->format('H:i'))->toBe('23:59');
});
