<?php

namespace App\Models\Collections;

use App\Models\PracticeSession;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;

/**
 * A list of practice sessions, newest first, with the score maths Home needs (docs/api-home.md).
 *
 * Every query on PracticeSession returns this class instead of a plain collection, so the
 * controller can write $sessions->scored()->pillars() and the calculations stay in one place.
 *
 * @extends Collection<int, PracticeSession>
 */
class PracticeSessionCollection extends Collection
{
    /** How many recent sessions the health score and the four pillars look at. */
    public const RECENT_SESSIONS = 5;

    /** Only the sessions the AI has finished scoring. */
    public function scored(): static
    {
        return $this->filter(fn (PracticeSession $session) => $session->isScored())->values();
    }

    /** Sessions recorded from $from (inclusive) up to $to (exclusive). No $to means "up to now". */
    public function recordedBetween(CarbonImmutable $from, ?CarbonImmutable $to = null): static
    {
        return $this->filter(function (PracticeSession $session) use ($from, $to) {
            return $session->recorded_at->greaterThanOrEqualTo($from)
                && ($to === null || $session->recorded_at->lessThan($to));
        })->values();
    }

    /** Rounded average of a score column, or null when there is nothing to average. */
    public function averageOf(string $column = 'score'): ?int
    {
        $scores = $this->pluck($column)->filter(fn ($score) => $score !== null);

        return $scores->isEmpty() ? null : (int) round($scores->avg());
    }

    /** Total recorded time, in whole minutes. */
    public function totalMinutes(): int
    {
        return (int) round($this->sum('length_seconds') / 60);
    }

    /**
     * [current streak, best streak] in days in a row with at least one session.
     * If nothing was recorded today yet, the current streak still counts up to yesterday.
     */
    public function streaks(CarbonImmutable $now): array
    {
        // toBase(): from here on it's a plain list of date strings, not of sessions.
        $days = $this->toBase()
            ->map(fn (PracticeSession $session) => $session->recorded_at->setTimezone($now->timezone)->toDateString())
            ->unique()
            ->sort()
            ->values();

        if ($days->isEmpty()) {
            return [0, 0];
        }

        $best = 1;
        $run = 1;

        for ($i = 1; $i < $days->count(); $i++) {
            $dayAfterPrevious = CarbonImmutable::parse($days[$i - 1])->addDay()->toDateString();
            $run = $days[$i] === $dayAfterPrevious ? $run + 1 : 1;
            $best = max($best, $run);
        }

        $practisedOn = $days->flip();
        $day = $practisedOn->has($now->toDateString()) ? $now : $now->subDay();
        $current = 0;

        while ($practisedOn->has($day->toDateString())) {
            $current++;
            $day = $day->subDay();
        }

        return [$current, $best];
    }

    /**
     * Content, Delivery, Structure and Engagement: each one's average over the last 5 sessions,
     * and its change from the 5 sessions before those. Call on scored sessions, newest first.
     */
    public function pillars(): array
    {
        if ($this->isEmpty()) {
            return [];
        }

        $recent = $this->take(self::RECENT_SESSIONS);
        $before = $this->slice(self::RECENT_SESSIONS, self::RECENT_SESSIONS);

        $pillars = [];

        foreach (PracticeSession::PILLARS as $name => $column) {
            $score = $recent->averageOf($column);
            $previous = $before->averageOf($column);

            $pillars[] = [
                'name' => $name,
                'score' => $score,
                'change' => $previous === null ? 0 : $score - $previous,
            ];
        }

        return $pillars;
    }

    /**
     * The overall health score: average of the last 5 sessions, its change from the 5 before,
     * when that window starts, and the weakest pillar. Null before the first scored session.
     * Call on scored sessions, newest first.
     */
    public function health(): ?array
    {
        if ($this->isEmpty()) {
            return null;
        }

        $recent = $this->take(self::RECENT_SESSIONS);
        $score = $recent->averageOf();
        $previous = $this->slice(self::RECENT_SESSIONS, self::RECENT_SESSIONS)->averageOf();
        $weakest = collect($this->pillars())->sortBy('score')->first();

        return [
            'score' => $score,
            'change' => $previous === null ? 0 : $score - $previous,
            'since' => $recent->last()->recorded_at->toIso8601String(),
            'weakest_pillar' => $weakest['name'],
        ];
    }
}