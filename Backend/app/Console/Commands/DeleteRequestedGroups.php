<?php

namespace App\Console\Commands;

use App\Models\Group;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Deletes groups whose Primary Host asked to delete them at least 14 days ago (docs/api-group-settings.md
 * section 4). Runs daily from the scheduler (routes/console.php).
 */
class DeleteRequestedGroups extends Command
{
    protected $signature = 'groups:delete-requested';

    protected $description = 'Delete groups whose 14-day deletion wait has ended';

    public function handle(): int
    {
        $due = Group::whereNotNull('deletion_requested_at')
            ->where('deletion_requested_at', '<=', now()->subDays(Group::DELETION_WAIT_DAYS))
            ->get();

        foreach ($due as $group) {
            Storage::disk('local')->deleteDirectory("group-images/{$group->id}");
            $group->delete();
        }

        $this->info("Deleted {$due->count()} group(s).");

        return self::SUCCESS;
    }
}
