<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A host's uploaded slides or document for an activity (docs/api-activities.md section 3).
 * The file is on the private "local" disk; only the group's hosts and members get to it through the API.
 */
class ActivityMaterial extends Model
{
    public const DISK = 'local';

    protected $fillable = [
        'uploaded_by',
        'path',
        'original_name',
        'mime_type',
        'size_bytes',
        'slide_count',
    ];

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }
}
