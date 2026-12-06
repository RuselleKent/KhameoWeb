<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Someone asking to join a group with a code (docs/api-groups.md section 5).
 * With a Unit's code (unit_id set) they'll be a Member of that Unit; with the group's own code
 * (unit_id null) they're asking to be staff, and the Primary Host picks Co-Host or Coach.
 */
class GroupJoinRequest extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_DECLINED = 'declined';

    protected $fillable = [
        'user_id',
        'unit_id',
        'status',
        'message',
    ];

    protected function casts(): array
    {
        return [
            'decided_at' => 'immutable_datetime',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** The host who approved or declined it (null when Khameo let them in). */
    public function decider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function scopePending(Builder $query): void
    {
        $query->where('status', self::STATUS_PENDING);
    }

    /**
     * True when they used a private group's own code (a staff request). In a public group the one
     * invite link makes people Members.
     */
    public function isForStaff(): bool
    {
        return $this->unit_id === null && ! $this->group->isPublic();
    }

    /** Marks it approved or declined by this host (null: Khameo let them in, e.g. no approval needed). */
    public function decide(string $status, ?User $host): void
    {
        $this->forceFill([
            'status' => $status,
            'decided_by' => $host?->id,
            'decided_at' => now(),
        ])->save();
    }
}
