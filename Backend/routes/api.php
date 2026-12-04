<?php

use App\Http\Controllers\Auth\ChangeEmailController;
use App\Http\Controllers\Auth\CurrentUserController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LoginTwoFactorController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Auth\ResendLoginCodeController;
use App\Http\Controllers\Auth\ResendVerificationCodeController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\Auth\VerifyEmailController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\Groups\ActivityController;
use App\Http\Controllers\Groups\ActivityMaterialController;
use App\Http\Controllers\Groups\ActivitySetupController;
use App\Http\Controllers\Groups\ActivityStatusController;
use App\Http\Controllers\Groups\JoinGroupController;
use App\Http\Controllers\Groups\JoinRequestController;
use App\Http\Controllers\Groups\StaffAssignmentController;
use App\Http\Controllers\Groups\StaffInviteController;
use App\Http\Controllers\Groups\UnitController;
use App\Http\Controllers\Groups\UnitMemberController;
use App\Http\Controllers\Groups\UnitStaffController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\Onboarding\CheckUsernameController;
use App\Http\Controllers\Onboarding\CompleteOnboardingController;
use App\Http\Controllers\Onboarding\RemoveAvatarController;
use App\Http\Controllers\Onboarding\SaveConsentController;
use App\Http\Controllers\Onboarding\UploadAvatarController;
use App\Http\Controllers\PingController;
use App\Http\Middleware\EnsureEmailIsVerified;
use App\Http\Middleware\EnsureOnboarded;
use Illuminate\Support\Facades\Route;

// Create account: /api/register → RegisterController
Route::post('/register', RegisterController::class)->middleware('throttle:6,1');

// Log in (the controller also locks out repeated failed tries). Verified accounts then enter an emailed code.
Route::post('/login', LoginController::class)->middleware('throttle:20,1');
Route::post('/login/two-factor', LoginTwoFactorController::class)->middleware('throttle:10,1');
Route::post('/login/two-factor/resend', ResendLoginCodeController::class)->middleware('throttle:6,1');

// Forgot / reset password (Laravel's password broker; reset never signs in)
Route::post('/forgot-password', ForgotPasswordController::class)->middleware('throttle:6,1');
Route::post('/reset-password', ResetPasswordController::class)->middleware('throttle:6,1');

// Routes for signed-in users
Route::middleware('auth:sanctum')->group(function () {
    // Who is signed in (the app calls this on every page load)
    Route::get('/user', CurrentUserController::class);

    Route::post('/logout', LogoutController::class);

    // Email verification code
    Route::post('/email/verify', VerifyEmailController::class)->middleware('throttle:10,1');
    Route::post('/email/resend', ResendVerificationCodeController::class)->middleware('throttle:6,1');
    // "Wrong email? Change it" (only before verifying)
    Route::post('/email/change', ChangeEmailController::class)->middleware('throttle:6,1');

    // Onboarding (docs/api-onboarding.md): verified email only
    Route::middleware(EnsureEmailIsVerified::class)->group(function () {
        Route::patch('/user/consent', SaveConsentController::class);
        Route::post('/user/avatar', UploadAvatarController::class)->middleware('throttle:10,1');
        Route::delete('/user/avatar', RemoveAvatarController::class);
        Route::get('/usernames/check', CheckUsernameController::class)->middleware('throttle:60,1');
        Route::patch('/user/onboarding', CompleteOnboardingController::class);
    });

    // The app itself (docs/api-home.md, docs/api-groups.md): verified email and onboarding finished.
    // Every query here is scoped to the signed-in user, so nobody can read another user's data.
    Route::middleware([EnsureEmailIsVerified::class, EnsureOnboarded::class])->group(function () {
        Route::get('/home', [HomeController::class, 'index']);
        Route::get('/home/upcoming', [HomeController::class, 'upcoming']);
        Route::get('/home/events', [HomeController::class, 'events']);

        // Groups (docs/api-groups.md)
        Route::get('/groups', [GroupController::class, 'index']);
        Route::get('/groups/lookup', [JoinGroupController::class, 'lookup'])->middleware('throttle:30,1');
        Route::post('/groups/join', [JoinGroupController::class, 'join'])->middleware('throttle:10,1');

        Route::prefix('/groups/{group}')->whereNumber('group')->scopeBindings()->group(function () {
            Route::get('/', [GroupController::class, 'show']);

            // Members & hosts and join requests (docs/api-groups.md sections 4–5)
            Route::get('/staff-invite', [StaffInviteController::class, 'show']);
            Route::post('/join-requests/{joinRequest}/approve', [JoinRequestController::class, 'approve']);
            Route::post('/join-requests/{joinRequest}/decline', [JoinRequestController::class, 'decline']);

            // Units and staff assignments (docs/api-units.md)
            Route::get('/units', [UnitController::class, 'index']);
            Route::post('/units', [UnitController::class, 'store']);
            Route::get('/units/{unit}', [UnitController::class, 'show']);
            Route::patch('/units/{unit}', [UnitController::class, 'update']);
            Route::put('/units/{unit}/staff', [UnitStaffController::class, 'update']);
            Route::delete('/units/{unit}/members/{member}', [UnitMemberController::class, 'destroy']);
            Route::get('/staff', [StaffAssignmentController::class, 'index']);
            Route::put('/staff', [StaffAssignmentController::class, 'update']);

            // Activities (docs/api-activities.md)
            Route::get('/activity-setup', [ActivitySetupController::class, 'show']);
            Route::get('/activity-templates/{activityTemplate}', [ActivitySetupController::class, 'template']);
            Route::delete('/activity-templates/{activityTemplate}', [ActivitySetupController::class, 'destroyTemplate']);
            Route::post('/activity-materials', [ActivityMaterialController::class, 'store'])->middleware('throttle:20,1');
            Route::get('/activities', [ActivityController::class, 'index']);
            Route::post('/activities', [ActivityController::class, 'store']);
            Route::get('/activities/{activity}', [ActivityController::class, 'show']);
            Route::put('/activities/{activity}', [ActivityController::class, 'update']);
            Route::post('/activities/{activity}/close', [ActivityStatusController::class, 'close']);
            Route::post('/activities/{activity}/cancel', [ActivityStatusController::class, 'cancel']);
            Route::post('/activities/{activity}/units/{unitId}/publish', [ActivityStatusController::class, 'publish'])->whereNumber('unitId');
        });
    });
});

// Test route: /api/ping → PingController@index
Route::get('/ping', [PingController::class, 'index']);
