<?php

namespace Database\Factories;

use App\Models\PracticeSession;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PracticeSession>
 */
class PracticeSessionFactory extends Factory
{
    protected $model = PracticeSession::class;

    /** An evaluated session with four pillar scores; `score` is their average. */
    public function definition(): array
    {
        $pillars = [
            'content_score' => fake()->numberBetween(55, 90),
            'delivery_score' => fake()->numberBetween(55, 90),
            'structure_score' => fake()->numberBetween(55, 90),
            'engagement_score' => fake()->numberBetween(55, 90),
        ];

        return [
            'user_id' => User::factory(),
            'title' => fake()->randomElement(['Elevator pitch', 'Thesis defense run-through', 'Job interview practice']),
            'status' => PracticeSession::STATUS_EVALUATED,
            'recorded_at' => now()->subDays(fake()->numberBetween(0, 20)),
            'length_seconds' => fake()->numberBetween(120, 600),
            'retry_count' => 0,
            'score' => (int) round(array_sum($pillars) / 4),
            ...$pillars,
            'feedback' => null,
        ];
    }

    /** Still being scored by the AI: no scores yet. */
    public function processing(): static
    {
        return $this->state(fn () => [
            'status' => PracticeSession::STATUS_PROCESSING,
            'score' => null,
            'content_score' => null,
            'delivery_score' => null,
            'structure_score' => null,
            'engagement_score' => null,
        ]);
    }

    /** Fixed scores, handy in tests: overall plus all four pillars set to `$score`. */
    public function scored(int $score): static
    {
        return $this->state(fn () => [
            'score' => $score,
            'content_score' => $score,
            'delivery_score' => $score,
            'structure_score' => $score,
            'engagement_score' => $score,
        ]);
    }
}