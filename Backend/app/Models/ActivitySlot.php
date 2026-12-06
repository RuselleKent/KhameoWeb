<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Someone who joined a public-group activity (docs/api-public-groups.md section 3).
 * With a slot_number they hold that slot; without one they're on the waitlist.
 */
class ActivitySlot extends Model
{
    protected $fillable = [
        'group_member_id',
        'slot_number',
        'attempts_used',
        'joined_at',
    ];

    protected function casts(): array
    {
        return [
            'joined_at' => 'immutable_datetime',
        ];
    }

    public function activity(): BelongsTo
    {
        return $this->belongsTo(Activity::class);
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(GroupMember::class, 'group_member_id');
    }

    /** People holding a slot. */
    public function scopeHeld(Builder $query): void
    {
        $query->whereNotNull('slot_number');
    }

    /** People on the waitlist, first in line first. */
    public function scopeWaiting(Builder $query): void
    {
        $query->whereNull('slot_number')->orderBy('joined_at')->orderBy('id');
    }

    public function isWaiting(): bool
    {
        return $this->slot_number === null;
    }
}
