<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Saved activity setups the Primary Host can start a new activity from (docs/api-activities.md section 8).
 * A template is a copy: changing or deleting it never changes activities made from it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');

            // Everything but the Units and dates, in the same shape the activity form sends.
            $table->json('setup');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_templates');
    }
};
