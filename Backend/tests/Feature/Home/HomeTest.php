<?php

use App\Models\PracticeSession;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function onboardedUser(): User
{
    $user = User::factory()->create();
    $user->forceFill(['onboarded_at' => now()])->save();

    return $user;
}

/** A scored session `$daysAgo` days back, at midday Manila time. */
function sessionFor(User $user, int $daysAgo, int $score, int $minutes = 5): PracticeSession
{
    return PracticeSession::factory()->for($user)->scored($score)->create([
        'recorded_at' => CarbonImmutable::now('Asia/Manila')->subDays($daysAgo)->setTime(12, 0)->utc(),
        'length_seconds' => $minutes * 60,
    ]);
}

beforeEach(function () {
    config(['khameo.timezone' => 'Asia/Manila']);
    // A fixed Thursday afternoon in Manila, so "this week" and streaks don't depend on when tests run.
    $this->travelTo(CarbonImmutable::parse('2026-12-03 15:00', 'Asia/Manila'));
});

it('refuses signed-out visitors', function () {
    $this->getJson('/api/home')->assertUnauthorized();
    $this->getJson('/api/home/upcoming')->assertUnauthorized();
    $this->getJson('/api/home/events?from=2026-12-01&to=2026-12-31')->assertUnauthorized();
});

it('refuses users who have not finished onboarding', function () {
    $this->actingAs(User::factory()->create())
        ->getJson('/api/home')
        ->assertForbidden()
        ->assertJsonPath('code', 'not_onboarded');
});

it('refuses users with an unverified email', function () {
    $user = User::factory()->unverified()->create();
    $user->forceFill(['onboarded_at' => now()])->save();

    $this->actingAs($user)->getJson('/api/home')->assertForbidden()->assertJsonPath('code', 'email_unverified');
});

it('shows an empty dashboard for a brand-new account', function () {
    $this->actingAs(onboardedUser())
        ->getJson('/api/home')
        ->assertOk()
        ->assertExactJson([
            'next_up' => null,
            'stats' => [
                'due_this_week' => 0,
                'streak_days' => 0,
                'best_streak' => '0 days',
                'average_score' => null,
                'average_change' => null,
                'minutes_this_week' => 0,
            ],
            'groups' => [],
            'health' => null,
            'pillars' => [],
        ]);
});

it('works out the numbers from the user’s own sessions', function () {
    $user = onboardedUser();
    // This week (Mon 30 Nov – today): 3 days in a row up to yesterday, 15 minutes in all.
    sessionFor($user, 1, 80, 5);
    sessionFor($user, 2, 80, 5);
    sessionFor($user, 3, 80, 5);
    // Last week: 70.
    sessionFor($user, 9, 70);
    sessionFor($user, 10, 70);

    $response = $this->actingAs($user)->getJson('/api/home')->assertOk();

    expect($response->json('stats'))->toMatchArray([
        'streak_days' => 3,
        'best_streak' => '3 days',
        'average_score' => 76,      // (80 × 3 + 70 × 2) / 5
        'average_change' => 10,     // 80 this week − 70 last week
        'minutes_this_week' => 15,
    ]);
    expect($response->json('health.score'))->toBe(76);
    expect($response->json('pillars'))->toHaveCount(4);
    expect($response->json('pillars.0'))->toMatchArray(['name' => 'Content', 'score' => 76, 'change' => 0]);
});

it('never shows another user’s sessions', function () {
    sessionFor(onboardedUser(), 1, 95, 30);

    $this->actingAs(onboardedUser())
        ->getJson('/api/home')
        ->assertOk()
        ->assertJsonPath('health', null)
        ->assertJsonPath('stats.minutes_this_week', 0);
});

it('leaves out sessions that are still being scored', function () {
    $user = onboardedUser();
    PracticeSession::factory()->for($user)->processing()->create(['recorded_at' => now()]);

    $this->actingAs($user)
        ->getJson('/api/home')
        ->assertOk()
        ->assertJsonPath('health', null)
        ->assertJsonPath('stats.streak_days', 1);
});

it('lists nothing coming up yet', function () {
    $this->actingAs(onboardedUser())->getJson('/api/home/upcoming?limit=5')->assertExactJson(['events' => []]);
});

it('puts the user’s sessions in the calendar range as past events', function () {
    $user = onboardedUser();
    $inRange = sessionFor($user, 2, 77);
    sessionFor($user, 40, 60);

    $this->actingAs($user)
        ->getJson('/api/home/events?from=2026-11-25T00:00:00Z&to=2026-12-05T00:00:00Z')
        ->assertOk()
        ->assertJsonCount(1, 'events')
        ->assertJsonPath('events.0.id', 'practice-'.$inRange->id)
        ->assertJsonPath('events.0.kind', 'past')
        ->assertJsonPath('events.0.status', 'done')
        ->assertJsonPath('events.0.score', 77);
});

it('checks the calendar range', function () {
    $this->actingAs(onboardedUser())
        ->getJson('/api/home/events?from=2026-12-10&to=2026-12-01')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('to');

    $this->getJson('/api/home/events?from=2026-01-01&to=2026-12-31')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('to');
});