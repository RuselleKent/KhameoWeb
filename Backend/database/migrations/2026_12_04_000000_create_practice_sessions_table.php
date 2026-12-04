<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * One recorded Solo Practice session and its AI scores (docs/api-home.md).
 * Home, Solo Practice and the Library all read from this table.
 * Scores stay empty until the session is evaluated.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('practice_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');

            // processing → evaluated, or failed (it can be retried)
            $table->string('status')->default('processing');
            $table->timestamp('recorded_at');
            $table->unsignedInteger('length_seconds')->default(0);
            $table->unsignedSmallInteger('retry_count')->default(0);

            // 0–100. Overall score, then the four pillars.
            $table->unsignedTinyInteger('score')->nullable();
            $table->unsignedTinyInteger('content_score')->nullable();
            $table->unsignedTinyInteger('delivery_score')->nullable();
            $table->unsignedTinyInteger('structure_score')->nullable();
            $table->unsignedTinyInteger('engagement_score')->nullable();
            $table->text('feedback')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'status', 'recorded_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('practice_sessions');
    }
};