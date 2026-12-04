<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Group activities: what members record and submit (docs/api-activities.md).
 * Its state comes from the dates: scheduled before opens_at, open until due_at, then locked, and published
 * once every Unit's results are out. cancelled_at stops it early.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();

            // Basics
            $table->string('title');
            $table->text('instructions')->nullable();
            $table->unsignedSmallInteger('time_limit_minutes');

            // Delivery: guided (slides or a script) or practice (answer questions).
            // Guided goal: visual (with slides) or memorized (no slides on screen).
            $table->string('delivery_method');
            $table->string('delivery_goal')->nullable();

            // Content: who brings the material (host or members), the host's file and its sections,
            // or the topic and questions of a practice round.
            $table->string('material_provider')->nullable();
            $table->foreignId('material_id')->nullable()->constrained('activity_materials')->nullOnDelete();
            $table->json('sections')->nullable();
            $table->string('topic')->nullable();
            $table->json('questions')->nullable();

            // The four pillars (weights and factors) plus custom criteria. Adds up to 100.
            $table->json('criteria');

            // Schedule and rules
            $table->timestamp('opens_at');
            $table->timestamp('due_at');
            $table->unsignedTinyInteger('attempts');
            $table->json('notify')->nullable();

            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['group_id', 'due_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activities');
    }
};
