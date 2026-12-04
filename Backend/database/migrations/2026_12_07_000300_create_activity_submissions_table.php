<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A member's submitted take for an activity (docs/api-activities.md section 7). Recording and the AI
 * score come from the Brain service (docs/api-brain.md); a Coach or host then sets the final score.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('activity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('unit_id')->constrained()->cascadeOnDelete();
            $table->foreignId('group_member_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('attempt')->default(1);

            // processing (Brain is scoring it), scored (AI score ready) or failed
            $table->string('status')->default('processing');
            $table->unsignedTinyInteger('ai_score')->nullable();

            // Set by the Coach or host. Counts for averages and leaderboards once set.
            $table->unsignedTinyInteger('final_score')->nullable();
            $table->foreignId('graded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('graded_at')->nullable();

            $table->timestamp('submitted_at');
            $table->timestamps();

            $table->unique(['activity_id', 'group_member_id', 'attempt']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_submissions');
    }
};
