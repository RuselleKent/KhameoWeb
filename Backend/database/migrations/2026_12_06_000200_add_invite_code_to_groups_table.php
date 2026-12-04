<?php

use App\Services\InviteCodeService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The group's own invite code (docs/api-groups.md section 3). In a private group it's the staff link:
 * Co-Hosts and Coaches ask to join with it. Members use a Unit's code instead.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->string('invite_code')->nullable()->unique()->after('status');

            // The Primary Host can turn the link off without replacing it.
            $table->boolean('invite_link_active')->default(true)->after('invite_code');
        });

        // Groups made before this migration get a code too.
        $codes = app(InviteCodeService::class);

        DB::table('groups')->whereNull('invite_code')->orderBy('id')->each(function ($group) use ($codes) {
            DB::table('groups')->where('id', $group->id)->update(['invite_code' => $codes->generate()]);
        });
    }

    public function down(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->dropUnique(['invite_code']);
            $table->dropColumn(['invite_code', 'invite_link_active']);
        });
    }
};