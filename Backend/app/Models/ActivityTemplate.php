<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A saved activity setup (docs/api-activities.md section 8): everything but the Units and dates.
 */
class ActivityTemplate extends Model
{
    protected $fillable = [
        'created_by',
        'title',
        'setup',
    ];

    protected function casts(): array
    {
        return [
            'setup' => 'array',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }
}
