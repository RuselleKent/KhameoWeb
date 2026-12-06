<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * The Primary Host asking another verified Host in the group to take over (docs/api-group-settings.md section 5).
 */
class GroupTransfer extends Model
{
    public const STATUS_WAITING = 'waiting';

    public const STATUS_ACCEPTED = 'accepted';

    public const STATUS_DECLINED = 'declined';

    /** What the old Primary Host becomes once it's accepted. */
    public const NEXT_ROLES = [GroupMember::ROLE_CO_HOST, GroupMember::ROLE_COACH, GroupMember::ROLE_MEMBER, 'leave'];

    protected $fillable = [
        'from_user_id',
        'to_user_id',
        'next_role',
        'status',
        'responded_at',
    ];

    protected function casts(): array
    {
        return [
            'responded_at' => 'immutable_datetime',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function from(): BelongsTo
    {
        return $this->belongsTo(User::class, 'from_user_id');
    }

    public function to(): BelongsTo
    {
        return $this->belongsTo(User::class, 'to_user_id');
    }

    public function scopeWaiting(Builder $query): void
    {
        $query->where('status', self::STATUS_WAITING);
    }
}
