<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * A private group's announcement (docs/api-announcements.md). No Units attached means "All Units".
 */
class Announcement extends Model
{
    public const MAX_LENGTH = 1000;

    protected $fillable = [
        'author_id',
        'body',
        'pinned',
        'locked',
    ];

    protected function casts(): array
    {
        return [
            'pinned' => 'boolean',
            'locked' => 'boolean',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /** The Units it's for. Empty means every Unit. */
    public function units(): BelongsToMany
    {
        return $this->belongsToMany(Unit::class)->orderBy('units.id');
    }

    /** Who has seen it, and when. */
    public function readers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'announcement_reads')->withPivot('read_at');
    }

    /**
     * Announcements someone in these Units can see: the ones for every Unit, plus the ones for these Units.
     * Pass null to see all of them (the Primary Host).
     *
     * @param  array<int>|null  $unitIds
     */
    public function scopeVisibleTo(Builder $query, ?array $unitIds): void
    {
        if ($unitIds === null) {
            return;
        }

        $query->where(function (Builder $query) use ($unitIds) {
            $query->whereDoesntHave('units')->orWhereHas('units', fn (Builder $units) => $units->whereIn('units.id', $unitIds));
        });
    }
}
