<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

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
        'analysis',
        'final_score',
        'scores',
        'notes',
        'feedback',
        'feedback_by',
        'feedback_at',
        'graded_by',
        'graded_at',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'analysis' => 'array',
            'scores' => 'array',
            'notes' => 'array',
            'graded_at' => 'immutable_datetime',
            'feedback_at' => 'immutable_datetime',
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

    public function grader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'graded_by');
    }

    /** The Coach who wrote the feedback (public groups). */
    public function feedbackAuthor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'feedback_by');
    }

    /** People who clapped for it in the Feed. */
    public function clappers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'submission_claps')->withTimestamps();
    }

    /** The AI's draft score for each pillar, e.g. ['content' => 72, …]. */
    public function aiPillars(): array
    {
        return $this->analysis['pillars'] ?? [];
    }

    /** Submissions with a final score (they count for averages and leaderboards). */
    public function scopeFinalized(Builder $query): void
    {
        $query->whereNotNull('final_score');
    }
}
