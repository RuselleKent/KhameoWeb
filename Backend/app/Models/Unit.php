<?php

namespace App\Models;

use App\Services\InviteCodeService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A class or team inside a private group (docs/api-units.md). Its people are group memberships:
 * Members who joined with its code, and the Co-Hosts and Coaches assigned to it.
 */
class Unit extends Model
{
    public const STATUS_ACTIVE = 'active';

    public const STATUS_CLOSED = 'closed';

    public const STATUS_ARCHIVED = 'archived';

    protected $attributes = [
        'status' => self::STATUS_ACTIVE,
    ];

    protected $fillable = [
        'name',
        'description',
        'status',
    ];

    protected static function booted(): void
    {
        // Every Unit gets its own join code when it's made.
        static::creating(function (Unit $unit) {
            $unit->code ??= app(InviteCodeService::class)->generate();
        });
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /** Everyone in the Unit (Members and assigned staff), through their group membership. */
    public function people(): BelongsToMany
    {
        return $this->belongsToMany(GroupMember::class, 'unit_members')->withTimestamps();
    }

    /** Active Members of the Unit (not staff). */
    public function members(): BelongsToMany
    {
        return $this->people()->active()->where('role', GroupMember::ROLE_MEMBER);
    }

    /** The Co-Hosts and Coaches assigned to the Unit. */
    public function staff(): BelongsToMany
    {
        return $this->people()->active()->whereIn('role', GroupMember::STAFF_ROLES);
    }

    /** Activities given to this Unit. */
    public function activities(): BelongsToMany
    {
        return $this->belongsToMany(Activity::class)->withPivot('results_published_at')->withTimestamps();
    }

    /** People waiting to join with this Unit's code. */
    public function joinRequests(): HasMany
    {
        return $this->hasMany(GroupJoinRequest::class)->pending();
    }

    /** Units on the "Current units" list (not archived). */
    public function scopeCurrent(Builder $query): void
    {
        $query->where('status', '!=', self::STATUS_ARCHIVED);
    }

    /** Only open Units accept new people. */
    public function acceptsMembers(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    /** The link people open to ask to join this Unit. */
    public function joinLink(): string
    {
        return Group::joinLinkFor($this->code);
    }
}
