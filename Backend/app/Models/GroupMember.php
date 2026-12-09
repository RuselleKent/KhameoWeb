<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One person's place in one group: their role there and whether they're active (docs/api-groups.md).
 */
class GroupMember extends Model
{
    public const ROLE_PRIMARY_HOST = 'primary_host';

    public const ROLE_CO_HOST = 'co_host';

    public const ROLE_COACH = 'coach';

    public const ROLE_MEMBER = 'member';

    /** Roles the Primary Host can give someone who asked to join as staff. */
    public const STAFF_ROLES = [self::ROLE_CO_HOST, self::ROLE_COACH];

    /** How each role is written in history lines. */
    public const ROLE_LABELS = [
        self::ROLE_PRIMARY_HOST => 'Primary Host',
        self::ROLE_CO_HOST => 'Co-Host',
        self::ROLE_COACH => 'Coach',
        self::ROLE_MEMBER => 'Member',
    ];

    public const STATUS_ACTIVE = 'active';

    public const STATUS_SUSPENDED = 'suspended';

    protected $fillable = [
        'user_id',
        'role',
        'status',
        'joined_at',
    ];

    protected function casts(): array
    {
        return [
            'joined_at' => 'immutable_datetime',
            'welcome_agreed_at' => 'immutable_datetime',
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

    /** The Units this person is in (a Member's own Unit, or the Units a staff member is assigned to). */
    public function units(): BelongsToMany
    {
        return $this->belongsToMany(Unit::class, 'unit_members')->withTimestamps();
    }

    /** Public groups: the activities this person joined (a slot or a waitlist place). */
    public function activitySlots(): HasMany
    {
        return $this->hasMany(ActivitySlot::class);
    }

    /** Only memberships that aren't suspended. */
    public function scopeActive(Builder $query): void
    {
        $query->where('status', self::STATUS_ACTIVE);
    }

    public function isStaff(): bool
    {
        return in_array($this->role, self::STAFF_ROLES, true);
    }
}
