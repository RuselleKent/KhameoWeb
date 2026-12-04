<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A member's submitted take (docs/api-activities.md section 7). The Brain service fills in the AI score;
 * the Coach or host sets the final score.
 */
class ActivitySubmission extends Model
{
    public const STATUS_PROCESSING = 'processing';

    public const STATUS_SCORED = 'scored';

    public const STATUS_FAILED = 'failed';

    protected $fillable = [
        'unit_id',
        'group_member_id',
        'attempt',
        'status',
        'ai_score',
        'final_score',
        'graded_by',
        'graded_at',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'graded_at' => 'immutable_datetime',
            'submitted_at' => 'immutable_datetime',
        ];
    }

    public function activity(): BelongsTo
    {
        return $this->belongsTo(Activity::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(GroupMember::class, 'group_member_id');
    }

    /** Submissions with a final score (they count for averages and leaderboards). */
    public function scopeFinalized(Builder $query): void
    {
        $query->whereNotNull('final_score');
    }
}
