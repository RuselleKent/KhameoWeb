<?php

namespace Database\Seeders;

use App\Models\PracticeSession;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

/**
 * Gives ONE existing account three weeks of sample Solo Practice sessions, so Home has real rows to show.
 * It never creates accounts: sign up and finish onboarding in the app first.
 *
 *   php artisan db:seed --class=SamplePracticeSessionsSeeder
 *
 * It asks for the account's email (or reads SEED_USER_EMAIL from .env), and replaces that account's
 * practice sessions. Other accounts are not touched, so a fresh account still shows the empty Home.
 */
class SamplePracticeSessionsSeeder extends Seeder
{
    /**
     * [days ago, time, title, minutes, content, delivery, structure, engagement]
     * Scores climb slowly and Engagement stays the weakest, so the dashboard tells a believable story.
     */
    private const SESSIONS = [
        [20, '19:00', 'Elevator pitch', 4, 62, 66, 60, 55],
        [18, '20:30', 'Self-introduction', 3, 64, 65, 63, 56],
        [16, '18:15', 'Thesis defense run-through', 9, 66, 68, 62, 58],
        [14, '19:40', 'Job interview practice', 6, 67, 70, 64, 58],
        [12, '21:00', 'Elevator pitch', 4, 70, 71, 65, 60],
        [10, '18:30', 'Persuasive speech', 7, 70, 72, 66, 61],
        [8, '19:10', 'Thesis defense run-through', 10, 72, 74, 68, 62],
        [6, '20:00', 'Impromptu questions', 5, 73, 74, 68, 63],
        [4, '19:30', 'Job interview practice', 6, 75, 76, 70, 64],
        [3, '18:45', 'Persuasive speech', 8, 76, 78, 70, 64],
        [2, '20:15', 'Thesis defense run-through', 11, 77, 78, 71, 65],
        [1, '19:00', 'Elevator pitch', 4, 78, 80, 72, 66],
        [0, '08:30', 'Storytelling warm-up', 5, 79, 80, 73, 67],
    ];

    public function run(): void
    {
        $email = env('SEED_USER_EMAIL') ?: $this->command->ask('Email of the account to fill with sample practice sessions');
        $user = User::where('email', trim((string) $email))->first();

        if (! $user) {
            $this->command->error("No account with the email \"{$email}\". Sign up in the app first, then run this again.");

            return;
        }

        $existing = $user->practiceSessions()->count();
        if ($existing > 0 && ! $this->command->confirm("{$email} already has {$existing} practice sessions. Replace them with the sample ones?", true)) {
            $this->command->warn('Nothing changed.');

            return;
        }

        $user->practiceSessions()->delete();

        $now = CarbonImmutable::now(config('khameo.timezone'));

        foreach (self::SESSIONS as [$daysAgo, $time, $title, $minutes, $content, $delivery, $structure, $engagement]) {
            [$hour, $minute] = array_map('intval', explode(':', $time));
            $recordedAt = $now->subDays($daysAgo)->setTime($hour, $minute);
            // Today's session must already be over.
            if ($recordedAt->isFuture()) {
                $recordedAt = $now->subHour();
            }

            $user->practiceSessions()->create([
                'title' => $title,
                'status' => PracticeSession::STATUS_EVALUATED,
                'recorded_at' => $recordedAt->utc(),
                'length_seconds' => $minutes * 60,
                'score' => (int) round(($content + $delivery + $structure + $engagement) / 4),
                'content_score' => $content,
                'delivery_score' => $delivery,
                'structure_score' => $structure,
                'engagement_score' => $engagement,
            ]);
        }

        // One still being scored, like a session just recorded.
        $user->practiceSessions()->create([
            'title' => 'Q&A drill',
            'status' => PracticeSession::STATUS_PROCESSING,
            'recorded_at' => $now->subMinutes(20)->utc(),
            'length_seconds' => 180,
        ]);

        $this->command->info('Added '.(count(self::SESSIONS) + 1)." sample practice sessions to {$email}. Refresh Home to see them.");
    }
}