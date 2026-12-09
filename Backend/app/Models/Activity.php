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

    /** Not live yet: a Coach's draft, or one sent back with a note. */
    public const STATE_DRAFT = 'draft';

    /** Written by a Coach and waiting for a Host to approve (private) or publish (public). */
    public const STATE_PENDING = 'pending';

    public const APPROVAL_APPROVED = 'approved';

    public const APPROVAL_DRAFT = 'draft';

    public const APPROVAL_PENDING = 'pending';

    public const APPROVAL_CHANGES_REQUESTED = 'changes_requested';

    public const METHOD_GUIDED = 'guided';

    public const METHOD_PRACTICE = 'practice';

    public const GOAL_VISUAL = 'visual';

    public const GOAL_MEMORIZED = 'memorized';

    public const PROVIDER_HOST = 'host';

    public const PROVIDER_MEMBERS = 'members';

    public const TIME_LIMITS = [5, 10, 15, 20, 30, 45, 60];

    public const MAX_ATTEMPTS = 3;

    public const NOTIFY_OPTIONS = ['10 minutes before', '30 minutes before', '1 hour before', '1 day before'];

    /** Public groups: how long members get to think and to answer each question, in seconds. */
    public const THINK_SECONDS = [0, 10, 15, 30];

    public const ANSWER_SECONDS = [30, 60, 120, 180, 300];

    /** Public groups: questions per activity. */
    public const MAX_QUESTIONS = 3;

    /** Public groups: slots a new activity starts with when the group uses default slots. */
    public const DEFAULT_SLOTS = 12;

    protected $attributes = [
        'approval' => self::APPROVAL_APPROVED,
        'waitlist_enabled' => true,
    ];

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
        'slot_count',
        'waitlist_enabled',
        'think_seconds',
        'answer_seconds',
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
            'reviewed_at' => 'immutable_datetime',
            'results_published_at' => 'immutable_datetime',
            'waitlist_enabled' => 'boolean',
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

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(ActivitySubmission::class);
    }

    /** Public groups: everyone who joined, holding a slot or on the waitlist. */
    public function slots(): HasMany
    {
        return $this->hasMany(ActivitySlot::class);
    }

    /** Public groups: people who asked to be told when it opens. */
    public function watchers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'activity_watchers')->withTimestamps();
    }

    /** Activities members can see: approved by a Host. */
    public function scopeLive(Builder $query): void
    {
        $query->where('approval', self::APPROVAL_APPROVED);
    }

    public function isLive(): bool
    {
        return $this->approval === self::APPROVAL_APPROVED;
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

        if ($this->approval === self::APPROVAL_PENDING) {
            return self::STATE_PENDING;
        }

        if (! $this->isLive()) {
            return self::STATE_DRAFT;
        }

        if ($this->opens_at->isFuture()) {
            return self::STATE_SCHEDULED;
        }

        if ($this->due_at->isFuture()) {
            return self::STATE_OPEN;
        }

        if ($this->slot_count !== null) {
            return $this->results_published_at ? self::STATE_PUBLISHED : self::STATE_LOCKED;
        }

        $units = $this->relationLoaded('units') ? $this->units : $this->units()->get();

        return $units->isNotEmpty() && $units->every(fn (Unit $unit) => $unit->pivot->results_published_at !== null)
            ? self::STATE_PUBLISHED
            : self::STATE_LOCKED;
    }

    /** Everything can still be changed before it opens (or while it's a draft or waiting for review). */
    public function isEditable(): bool
    {
        return in_array($this->state(), [self::STATE_SCHEDULED, self::STATE_DRAFT, self::STATE_PENDING], true);
    }

    /** Public-group activities have slots; private ones go to Units. */
    public function hasSlots(): bool
    {
        return $this->slot_count !== null;
    }

    /**
     * "Guided · Visual", "Guided · Memorized" or "Practice question"; in a public group
     * "Question · 1 prompt" or "Question · 3 questions".
     */
    public function typeLabel(): string
    {
        if ($this->hasSlots()) {
            $count = count($this->questions ?? []);

            return $count > 1 ? "Question · {$count} questions" : 'Question · 1 prompt';
        }

        if ($this->delivery_method === self::METHOD_PRACTICE) {
            return 'Practice question';
        }

        return 'Guided · '.($this->delivery_goal === self::GOAL_MEMORIZED ? 'Memorized' : 'Visual');
    }
}
