<?php

return [

    // Version of the recording consent text (docs/api-onboarding.md section 1). Bump it when the text
    // changes; agreeing again to the same version keeps the original time.
    'consent_version' => '2026-11',

    // How long a log in may wait for its emailed code before it has to start again (docs/api-auth.md 2a).
    'login_code_window_minutes' => 15,

    // Where "today" and "this week" start for Home's streak and weekly numbers (docs/api-home.md).
    // The server clock stays in UTC; only these day boundaries use this timezone.
    'timezone' => env('KHAMEO_TIMEZONE', 'Asia/Manila'),

];