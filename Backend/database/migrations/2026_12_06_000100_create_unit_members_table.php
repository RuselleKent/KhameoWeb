<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Who belongs to each Unit (docs/api-units.md). Each row links a Unit to one group membership, so the
 * person's role there (Co-Host, Coach or Member) comes from group_members.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('unit_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('unit_id')->constrained()->cascadeOnDelete();
            $table->foreignId('group_member_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['unit_id', 'group_member_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('unit_members');
    }
};