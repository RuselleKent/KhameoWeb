<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A group activity (docs/api-activities.md). Its state is worked out from its dates, so it never goes stale:
 * scheduled → open → locked → published (every Unit's results out), or cancelled.
 */
class Activity extends Model
{
    public const STATE_SCHEDULED = 'scheduled';

    public const STATE_OPEN = 'open';

    public const STATE_LOCKED = 'locked';

    public const STATE_PUBLISHED = 'published';

    public const STATE_CANCELLED = 'cancelled';

    public const METHOD_GUIDED = 'guided';

    public const METHOD_PRACTICE = 'practice';

    public const GOAL_VISUAL = 'visual';

    public const GOAL_MEMORIZED = 'memorized';

    public const PROVIDER_HOST = 'host';

    public const PROVIDER_MEMBERS = 'members';

    public const TIME_LIMITS = [5, 10, 15, 20, 30, 45, 60];

    public const MAX_ATTEMPTS = 3;

    public const NOTIFY_OPTIONS = ['10 minutes before', '30 minutes before', '1 hour before', '1 day before'];

    protected $fillable = [
        'title',
        'instructions',
        'time_limit_minutes',
        'delivery_method',
        'delivery_goal',
        'material_provider',
        'material_id',
        'sections',
        'topic',
        'questions',
        'criteria',
        'opens_at',
        'due_at',
        'attempts',
        'notify',
    ];

    protected function casts(): array
    {
        return [
            'sections' => 'array',
            'questions' => 'array',
            'criteria' => 'array',
            'notify' => 'array',
            'opens_at' => 'immutable_datetime',
            'due_at' => 'immutable_datetime',
            'cancelled_at' => 'immutable_datetime',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(ActivityMaterial::class);
    }

    /** The Units it's for. The pivot says when each Unit's results were published. */
    public function units(): BelongsToMany
    {
        return $this->belongsToMany(Unit::class)->withPivot('results_published_at')->withTimestamps()->orderBy('units.id');
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(ActivitySubmission::class);
    }

    /** Activities that haven't been cancelled. */
    public function scopeActive(Builder $query): void
    {
        $query->whereNull('cancelled_at');
    }

    /** Activities open right now. */
    public function scopeOpenNow(Builder $query): void
    {
        $query->active()->where('opens_at', '<=', now())->where('due_at', '>', now());
    }

    public function state(): string
    {
        if ($this->cancelled_at) {
            return self::STATE_CANCELLED;
        }

        if ($this->opens_at->isFuture()) {
            return self::STATE_SCHEDULED;
        }

        if ($this->due_at->isFuture()) {
            return self::STATE_OPEN;
        }

        $units = $this->relationLoaded('units') ? $this->units : $this->units()->get();

        return $units->isNotEmpty() && $units->every(fn (Unit $unit) => $unit->pivot->results_published_at !== null)
            ? self::STATE_PUBLISHED
            : self::STATE_LOCKED;
    }

    /** Everything can still be changed before it opens. */
    public function isEditable(): bool
    {
        return $this->state() === self::STATE_SCHEDULED;
    }

    /** "Guided · Visual", "Guided · Memorized" or "Practice question". */
    public function typeLabel(): string
    {
        if ($this->delivery_method === self::METHOD_PRACTICE) {
            return 'Practice question';
        }

        return 'Guided · '.($this->delivery_goal === self::GOAL_MEMORIZED ? 'Memorized' : 'Visual');
    }
}
