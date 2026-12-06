<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Groups whose Primary Host asked to delete them are deleted after the 14-day wait (docs/api-group-settings.md).
Schedule::command('groups:delete-requested')->daily();
