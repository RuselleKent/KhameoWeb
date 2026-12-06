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
use App\Http\Controllers\Groups\ActivitySlotController;
use App\Http\Controllers\Groups\ActivityStatusController;
use App\Http\Controllers\Groups\AnalyticsController;
use App\Http\Controllers\Groups\AnnouncementController;
use App\Http\Controllers\Groups\FeedbackController;
use App\Http\Controllers\Groups\FeedController;
use App\Http\Controllers\Groups\GradingController;
use App\Http\Controllers\Groups\GroupAccessController;
use App\Http\Controllers\Groups\GroupDangerZoneController;
use App\Http\Controllers\Groups\GroupHistoryController;
use App\Http\Controllers\Groups\GroupProfileController;
use App\Http\Controllers\Groups\JoinGroupController;
use App\Http\Controllers\Groups\JoinRequestController;
use App\Http\Controllers\Groups\MemberDirectoryController;
use App\Http\Controllers\Groups\MemberUnitController;
use App\Http\Controllers\Groups\OverviewController;
use App\Http\Controllers\Groups\StaffAssignmentController;
use App\Http\Controllers\Groups\StaffInviteController;
use App\Http\Controllers\Groups\UnitController;
use App\Http\Controllers\Groups\UnitMemberController;
use App\Http\Controllers\Groups\UnitStaffController;
use App\Http\Controllers\Groups\WelcomeScreenController;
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
        Route::post('/groups', [GroupController::class, 'store'])->middleware('throttle:10,1');
        Route::get('/groups/lookup', [JoinGroupController::class, 'lookup'])->middleware('throttle:30,1');
        Route::post('/groups/join', [JoinGroupController::class, 'join'])->middleware('throttle:10,1');

        Route::prefix('/groups/{group}')->whereNumber('group')->scopeBindings()->group(function () {
            Route::get('/', [GroupController::class, 'show']);
            Route::delete('/membership', [GroupController::class, 'leave']);
            Route::get('/images/{kind}', [GroupProfileController::class, 'image'])->whereIn('kind', ['cover', 'logo']);

            // History & settings (docs/api-group-settings.md)
            Route::get('/profile', [GroupProfileController::class, 'show']);
            Route::post('/profile', [GroupProfileController::class, 'update']);
            Route::get('/settings/summary', [GroupHistoryController::class, 'summary']);
            Route::get('/welcome', [WelcomeScreenController::class, 'show']);
            Route::put('/welcome', [WelcomeScreenController::class, 'update']);
            Route::post('/welcome/agree', [WelcomeScreenController::class, 'agree']);
            Route::get('/access', [GroupAccessController::class, 'show']);
            Route::patch('/access', [GroupAccessController::class, 'update']);
            Route::post('/staff-link', [GroupAccessController::class, 'replaceLink']);
            Route::patch('/staff-link', [GroupAccessController::class, 'setLinkActive']);
            Route::get('/danger', [GroupDangerZoneController::class, 'show']);
            Route::post('/deletion', [GroupDangerZoneController::class, 'requestDeletion']);
            Route::delete('/deletion', [GroupDangerZoneController::class, 'cancelDeletion']);
            Route::post('/transfers', [GroupDangerZoneController::class, 'requestTransfer']);
            Route::delete('/transfers/{transfer}', [GroupDangerZoneController::class, 'cancelTransfer']);
            Route::post('/transfers/{transfer}/accept', [GroupDangerZoneController::class, 'acceptTransfer']);
            Route::post('/transfers/{transfer}/decline', [GroupDangerZoneController::class, 'declineTransfer']);
            Route::get('/history', [GroupHistoryController::class, 'index']);

            // Overview, analytics and announcements (docs/api-overview.md, docs/api-announcements.md)
            Route::get('/overview', [OverviewController::class, 'show']);
            Route::get('/analytics', [AnalyticsController::class, 'show']);
            Route::get('/announcements', [AnnouncementController::class, 'index']);
            Route::post('/announcements', [AnnouncementController::class, 'store']);
            Route::patch('/announcements/{announcement}', [AnnouncementController::class, 'update']);
            Route::delete('/announcements/{announcement}', [AnnouncementController::class, 'destroy']);

            // Members & hosts and join requests (docs/api-groups.md sections 4–5)
            Route::get('/staff-invite', [StaffInviteController::class, 'show']);
            Route::get('/join-requests', [JoinRequestController::class, 'index']);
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
            Route::post('/activities/publish-ready', [ActivityStatusController::class, 'publishReady']);
            Route::get('/activities/{activity}', [ActivityController::class, 'show']);
            Route::put('/activities/{activity}', [ActivityController::class, 'update']);
            Route::post('/activities/{activity}/close', [ActivityStatusController::class, 'close']);
            Route::post('/activities/{activity}/cancel', [ActivityStatusController::class, 'cancel']);
            Route::post('/activities/{activity}/units/{unitId}/publish', [ActivityStatusController::class, 'publish'])->whereNumber('unitId');
            Route::post('/activities/{activity}/approve', [ActivityController::class, 'approve']);
            Route::post('/activities/{activity}/request-changes', [ActivityController::class, 'requestChanges']);

            // Members and staff of a private group (docs/api-member-unit.md, docs/api-grading.md, docs/api-members.md)
            Route::get('/my-unit', [MemberUnitController::class, 'overview']);
            Route::get('/leaderboard', [MemberUnitController::class, 'leaderboard']);
            Route::get('/my-progress', [MemberUnitController::class, 'progress']);
            Route::get('/review-queue', [GradingController::class, 'queue']);
            Route::get('/submissions/{submission}', [GradingController::class, 'show']);
            Route::put('/submissions/{submission}/grade', [GradingController::class, 'grade']);
            Route::get('/members', [MemberDirectoryController::class, 'index']);
            Route::get('/members/{member}', [MemberDirectoryController::class, 'show']);
            Route::patch('/members/{member}', [MemberDirectoryController::class, 'update']);
            Route::post('/members/{member}/suspend', [MemberDirectoryController::class, 'suspend']);
            Route::post('/members/{member}/reinstate', [MemberDirectoryController::class, 'reinstate']);
            Route::delete('/members/{member}', [MemberDirectoryController::class, 'destroy']);

            // Public groups: slots, Feed, feedback (docs/api-public-groups.md)
            Route::get('/activities/{activity}/slots', [ActivitySlotController::class, 'show']);
            Route::put('/activities/{activity}/slots', [ActivitySlotController::class, 'resize']);
            Route::post('/activities/{activity}/slots/{number}/release', [ActivitySlotController::class, 'release'])->whereNumber('number');
            Route::post('/activities/{activity}/waitlist/promote', [ActivitySlotController::class, 'promote']);
            Route::post('/activities/{activity}/join', [ActivitySlotController::class, 'join']);
            Route::delete('/activities/{activity}/join', [ActivitySlotController::class, 'leave']);
            Route::post('/activities/{activity}/watch', [ActivitySlotController::class, 'watch']);
            Route::delete('/activities/{activity}/watch', [ActivitySlotController::class, 'unwatch']);
            Route::post('/activities/{activity}/publish-results', [ActivitySlotController::class, 'publishResults']);
            Route::get('/feed', [FeedController::class, 'index']);
            Route::post('/feed/{submission}/clap', [FeedController::class, 'clap']);
            Route::delete('/feed/{submission}/clap', [FeedController::class, 'unclap']);
            Route::get('/my-submissions', [FeedController::class, 'mine']);
            Route::get('/my-submissions/{submission}', [FeedController::class, 'show']);
            Route::get('/feedback-queue', [FeedbackController::class, 'queue']);
            Route::put('/submissions/{submission}/feedback', [FeedbackController::class, 'store']);
        });
    });
});

// Test route: /api/ping → PingController@index
Route::get('/ping', [PingController::class, 'index']);
