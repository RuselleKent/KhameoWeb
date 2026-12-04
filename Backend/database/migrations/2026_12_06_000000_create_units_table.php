<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Units: the classes or teams inside a private group (docs/api-units.md). Members join one Unit with
 * its code; activities and rankings are per Unit.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();

            // Members ask to join this Unit with this code.
            $table->string('code')->unique();

            // active, closed (no new members) or archived (hidden from the current list). Hosts can undo each.
            $table->string('status')->default('active');

            $table->timestamps();

            // Two Units in one group can't share a name.
            $table->unique(['group_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('units');
    }
};