<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * App data (Home, and later Groups, Practice, Library) is only for users who finished onboarding.
 * Answers 403 { "message": "…", "code": "not_onboarded" }, so the app can open /onboarding.
 * Use after auth:sanctum and EnsureEmailIsVerified.
 */
class EnsureOnboarded
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->onboarded_at === null) {
            return response()->json([
                'message' => 'Finish setting up your account first.',
                'code' => 'not_onboarded',
            ], 403);
        }

        return $next($request);
    }
}