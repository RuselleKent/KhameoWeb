<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Activities written by Coaches wait for a Host (approval), and public-group activities have slots
 * (docs/api-activities.md sections 9–10, docs/api-public-groups.md).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('activities', function (Blueprint $table) {
            // approved (live), draft (still being written), pending (waiting for a Host),
            // changes_requested (sent back to the Coach with a note)
            $table->string('approval')->default('approved')->after('created_by');
            $table->string('review_note', 500)->nullable()->after('approval');
            $table->foreignId('reviewed_by')->nullable()->after('review_note')->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable()->after('reviewed_by');

            // Public groups: how many slots, the waitlist, and the answer rules of each question.
            $table->unsignedSmallInteger('slot_count')->nullable();
            $table->boolean('waitlist_enabled')->default(true);
            $table->unsignedSmallInteger('think_seconds')->nullable();
            $table->unsignedSmallInteger('answer_seconds')->nullable();
            // Public groups: when the submissions went to the Feed.
            $table->timestamp('results_published_at')->nullable();
        });

        Schema::table('activity_submissions', function (Blueprint $table) {
            // Public groups have no Units.
            $table->foreignId('unit_id')->nullable()->change();

            // From the Brain: { pillars: { content: 72, … }, factors: { filler: 58, … }, transcript: [{ time, text }],
            // telemetry: [{ label, value, note, warn }], prompt, duration_seconds }
            $table->json('analysis')->nullable()->after('ai_score');
            // The grader's scores per pillar and custom criterion, their timestamp notes and overall feedback.
            $table->json('scores')->nullable()->after('final_score');
            $table->json('notes')->nullable()->after('scores');
            $table->text('feedback')->nullable()->after('notes');
            // Public groups: the Coach's text feedback (no score).
            $table->foreignId('feedback_by')->nullable()->after('feedback')->constrained('users')->nullOnDelete();
            $table->timestamp('feedback_at')->nullable()->after('feedback_by');
        });
    }

    public function down(): void
    {
        Schema::table('activity_submissions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('feedback_by');
            $table->dropColumn(['analysis', 'scores', 'notes', 'feedback', 'feedback_at']);
        });

        Schema::table('activities', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropColumn([
                'approval', 'review_note', 'reviewed_at', 'slot_count', 'waitlist_enabled',
                'think_seconds', 'answer_seconds', 'results_published_at',
            ]);
        });
    }
};
