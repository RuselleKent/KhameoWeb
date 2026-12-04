<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A group: a school class or a community that practises together (docs/api-groups.md).
 * Who is in it, and with which role, lives in group_members.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();

            // private: invite only. public: anyone can find it and ask to join.
            $table->string('privacy');

            // school: belongs to an organization (shown under the name). community: open interest group.
            $table->string('kind');
            $table->string('organization')->nullable();

            // active, or deactivated by its Primary Host (it can be restored)
            $table->string('status')->default('active');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('groups');
    }
};