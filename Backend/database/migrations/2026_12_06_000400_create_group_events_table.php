<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The group's history: who changed what, and when (docs/api-groups.md section 6). The Overview shows the
 * latest ones under "Recent changes"; History & settings shows them all. Rows are never edited.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();

            // Who did it. Null means Khameo itself ("System"), e.g. an activity opening on schedule.
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();

            // members, activities or settings (the filter on the history page)
            $table->string('type');

            // Read as "{action} {target_label}{detail}", e.g. "Approved" + "Nina Gomez" + " into BSIT 4-A".
            $table->string('action');
            $table->string('target_label')->nullable();
            $table->string('target_path')->nullable();
            $table->string('detail')->nullable();

            $table->timestamp('created_at')->useCurrent();

            $table->index(['group_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('group_events');
    }
};