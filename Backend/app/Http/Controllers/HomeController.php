<?php

namespace App\Http\Controllers;

use App\Http\Requests\Home\HomeEventsRequest;
use App\Http\Requests\Home\HomeUpcomingRequest;
use App\Http\Resources\GroupResource;
use App\Http\Resources\HomeEventResource;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * The Home page (docs/api-home.md). Every answer is built from the signed-in user's own rows.
 *
 * Parts that come from modules without a backend yet are empty on purpose, so the app shows
 * its "nothing here yet" states: next_up (Real Time Rehearsal), due_this_week (group activities)
 * and the upcoming list.
 */
class HomeController extends Controller
{
    /** How many groups "Groups easy access" shows. */
    private const GROUP_SHORTCUTS = 4;

    /** GET /api/home: the dashboard. */
    public function index(Request $request): JsonResponse
    {
        $now = CarbonImmutable::now(config('khameo.timezone'));

        // Newest first. Every recorded session counts for minutes and streaks; only scored ones for scores.
        $sessions = $request->user()->practiceSessions()->latest('recorded_at')->limit(500)->get();
        $scored = $sessions->scored();

        [$streak, $bestStreak] = $sessions->streaks($now);

        $thisWeek = $scored->recordedBetween($now->subDays(7));
        $lastWeek = $scored->recordedBetween($now->subDays(14), $now->subDays(7));

        return response()->json([
            'next_up' => null,
            'stats' => [
                'due_this_week' => 0,
                'streak_days' => $streak,
                'best_streak' => $bestStreak.' '.($bestStreak === 1 ? 'day' : 'days'),
                'average_score' => $scored->recordedBetween($now->subDays(30))->averageOf(),
                'average_change' => $thisWeek->isEmpty() || $lastWeek->isEmpty()
                    ? null
                    : $thisWeek->averageOf() - $lastWeek->averageOf(),
                'minutes_this_week' => $sessions->recordedBetween($now->startOfWeek())->totalMinutes(),
            ],
            'groups' => GroupResource::collection($request->user()->groupsWithMyRole(self::GROUP_SHORTCUTS)),
            'health' => $scored->health(),
            'pillars' => $scored->pillars(),
        ]);
    }

    /** GET /api/home/upcoming?limit=: nothing can be scheduled yet, so the list is empty. */
    public function upcoming(HomeUpcomingRequest $request): JsonResponse
    {
        return response()->json(['events' => []]);
    }

    /** GET /api/home/events?from=&to=: the user's practice sessions in that range, oldest first. */
    public function events(HomeEventsRequest $request): JsonResponse
    {
        $sessions = $request->user()->practiceSessions()
            ->where('recorded_at', '>=', $request->rangeStart())
            ->where('recorded_at', '<', $request->rangeEnd())
            ->oldest('recorded_at')
            ->get();

        return response()->json(['events' => HomeEventResource::collection($sessions)]);
    }
}