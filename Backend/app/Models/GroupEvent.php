<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One line of a group's history (docs/api-groups.md section 6). Made with Group::record(), never edited.
 */
class GroupEvent extends Model
{
    public const TYPE_MEMBERS = 'members';

    public const TYPE_ACTIVITIES = 'activities';

    public const TYPE_SETTINGS = 'settings';

    // Only created_at: history rows never change.
    public const UPDATED_AT = null;

    protected $fillable = [
        'actor_id',
        'type',
        'action',
        'target_label',
        'target_path',
        'detail',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'immutable_datetime',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}