<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Which Units an activity is for. Each Unit's results (and its leaderboard) are published on their own.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_unit', function (Blueprint $table) {
            $table->id();
            $table->foreignId('activity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('unit_id')->constrained()->cascadeOnDelete();
            $table->timestamp('results_published_at')->nullable();
            $table->timestamps();

            $table->unique(['activity_id', 'unit_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_unit');
    }
};
