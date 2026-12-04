<?php

namespace App\Models;

use App\Models\Collections\PracticeSessionCollection;
use Illuminate\Database\Eloquent\Attributes\CollectedBy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One recorded Solo Practice session and its AI scores (docs/api-home.md).
 * Home, Solo Practice and the Library all read from the practice_sessions table.
 */
#[CollectedBy(PracticeSessionCollection::class)]
class PracticeSession extends Model
{
    use HasFactory;

    public const STATUS_PROCESSING = 'processing';

    public const STATUS_FAILED = 'failed';

    public const STATUS_EVALUATED = 'evaluated';

    /** Pillar name shown in the app => its score column. */
    public const PILLARS = [
        'Content' => 'content_score',
        'Delivery' => 'delivery_score',
        'Structure' => 'structure_score',
        'Engagement' => 'engagement_score',
    ];

    protected $fillable = [
        'title',
        'status',
        'recorded_at',
        'length_seconds',
        'retry_count',
        'score',
        'content_score',
        'delivery_score',
        'structure_score',
        'engagement_score',
        'feedback',
    ];

    protected function casts(): array
    {
        return [
            'recorded_at' => 'immutable_datetime',
            'length_seconds' => 'integer',
            'retry_count' => 'integer',
            'score' => 'integer',
            'content_score' => 'integer',
            'delivery_score' => 'integer',
            'structure_score' => 'integer',
            'engagement_score' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** True once the AI has scored this session. */
    public function isScored(): bool
    {
        return $this->status === self::STATUS_EVALUATED && $this->score !== null;
    }
}