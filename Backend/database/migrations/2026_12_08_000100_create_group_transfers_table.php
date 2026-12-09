<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A Primary Host asking a verified Host in the group to take over (docs/api-group-settings.md section 5).
 * The other Host accepts or declines; `next_role` is what the old Primary Host becomes after.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('group_transfers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('from_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('to_user_id')->constrained('users')->cascadeOnDelete();
            // co_host, coach, member, or leave
            $table->string('next_role');
            // waiting, accepted or declined
            $table->string('status')->default('waiting');
            $table->timestamp('responded_at')->nullable();
            $table->timestamps();

            $table->index(['group_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('group_transfers');
    }
};
