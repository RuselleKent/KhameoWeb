<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Who is in each group, and their role there (docs/api-groups.md).
 * Roles belong to the group, not to the account: one person can be a Primary Host in one group
 * and a Member in another.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();

            // primary_host (exactly one per group), co_host, coach or member
            $table->string('role');

            // active, or suspended by the group's hosts
            $table->string('status')->default('active');
            $table->timestamp('joined_at');

            $table->timestamps();

            // A person is in a group once, with one role.
            $table->unique(['group_id', 'user_id']);
            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('group_members');
    }
};