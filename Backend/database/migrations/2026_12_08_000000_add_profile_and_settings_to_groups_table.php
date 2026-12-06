<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * What the Primary Host sets in History & settings (docs/api-group-settings.md): the group's profile
 * (tagline, category, cover and logo), its welcome screen, its access rules, and a pending deletion.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->string('tagline', 120)->nullable()->after('name');
            $table->string('category')->nullable()->after('description');
            $table->string('cover_path')->nullable()->after('category');
            $table->string('logo_path')->nullable()->after('cover_path');
            // Access rules and Co-Host permissions (private), or slot and publishing rules (public).
            $table->json('settings')->nullable();
            // { enabled, title, message, rules: [{ id, text }], mustAgree, reagreeOnChange }
            $table->json('welcome')->nullable();
            $table->foreignId('profile_updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('profile_updated_at')->nullable();
            $table->timestamp('welcome_updated_at')->nullable();
            $table->timestamp('access_updated_at')->nullable();
            // Set when the Primary Host asks to delete the group; it's deleted 14 days later unless cancelled.
            $table->timestamp('deletion_requested_at')->nullable();
        });

        Schema::table('group_members', function (Blueprint $table) {
            // When they last agreed to the welcome screen's rules.
            $table->timestamp('welcome_agreed_at')->nullable();
        });

        Schema::table('group_join_requests', function (Blueprint $table) {
            // An optional note from the person asking (public groups show it to the Primary Host).
            $table->string('message', 300)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('group_join_requests', function (Blueprint $table) {
            $table->dropColumn('message');
        });

        Schema::table('group_members', function (Blueprint $table) {
            $table->dropColumn('welcome_agreed_at');
        });

        Schema::table('groups', function (Blueprint $table) {
            $table->dropConstrainedForeignId('profile_updated_by');
            $table->dropColumn([
                'tagline', 'category', 'cover_path', 'logo_path', 'settings', 'welcome',
                'profile_updated_at', 'welcome_updated_at', 'access_updated_at', 'deletion_requested_at',
            ]);
        });
    }
};
