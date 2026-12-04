<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Slides or documents a host uploads for a group activity (docs/api-activities.md section 3).
 * Uploaded first, then linked to the activity when it's saved. Files live on the private "local" disk.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('activity_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('path');
            $table->string('original_name');
            $table->string('mime_type');
            $table->unsignedInteger('size_bytes');

            // Read from the file when it's uploaded; null when it can't be counted.
            $table->unsignedSmallInteger('slide_count')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_materials');
    }
};
