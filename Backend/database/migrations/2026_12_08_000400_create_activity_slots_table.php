<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Who joined a public-group activity (docs/api-public-groups.md section 3). With a slot_number they hold
 * that slot; without one they're on the waitlist, in the order they joined. Also: who asked to be told when
 * an activity opens, and the Claps on published submissions.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('activity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('group_member_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('slot_number')->nullable();
            // Takes recorded so far (the Brain counts them); 0 means "No attempt yet".
            $table->unsignedTinyInteger('attempts_used')->default(0);
            $table->timestamp('joined_at');
            $table->timestamps();

            $table->unique(['activity_id', 'group_member_id']);
            $table->unique(['activity_id', 'slot_number']);
        });

        Schema::create('activity_watchers', function (Blueprint $table) {
            $table->foreignId('activity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['activity_id', 'user_id']);
        });

        Schema::create('submission_claps', function (Blueprint $table) {
            $table->foreignId('activity_submission_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['activity_submission_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('submission_claps');
        Schema::dropIfExists('activity_watchers');
        Schema::dropIfExists('activity_slots');
    }
};
