<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Group;
use App\Models\GroupEvent;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Saving the "New activity" wizard, and the host's actions on an activity (docs/api-activities.md).
 * Every change is written to the group's history.
 */
class ActivityService
{
    /** Fields of the form that are kept in a template (no Units, no dates). */
    private const TEMPLATE_FIELDS = [
        'title', 'instructions', 'time_limit_minutes', 'criteria', 'delivery_method', 'delivery_goal',
        'material_provider', 'sections', 'topic', 'questions', 'attempts', 'notify',
    ];

    /** @param  array<string, mixed>  $data  validated by SaveActivityRequest */
    public function create(Group $group, User $host, array $data): Activity
    {
        return DB::transaction(function () use ($group, $host, $data) {
            $activity = $group->activities()->make($this->attributes($data));
            $activity->created_by = $host->id;
            $activity->save();
            $activity->units()->sync($data['unit_ids']);

            if ($data['save_as_template'] ?? false) {
                $group->activityTemplates()->create([
                    'created_by' => $host->id,
                    'title' => $data['title'],
                    'setup' => Arr::only($data, self::TEMPLATE_FIELDS),
                ]);
            }

            $action = $activity->opens_at->isFuture() ? 'Scheduled' : 'Published';
            $group->record($host, GroupEvent::TYPE_ACTIVITIES, $action, $activity->title, $group->path("activities/{$activity->id}"));

            return $activity;
        });
    }

    /** Only before it opens (the controller checks). Units and every setting can change. */
    public function update(Activity $activity, User $host, array $data): Activity
    {
        return DB::transaction(function () use ($activity, $host, $data) {
            $activity->update($this->attributes($data));
            $activity->units()->sync($data['unit_ids']);

            $activity->group->record($host, GroupEvent::TYPE_ACTIVITIES, 'Edited', $activity->title, $activity->group->path("activities/{$activity->id}"));

            return $activity;
        });
    }

    /** Locks it now instead of at its due time. Submissions so far stay. */
    public function closeNow(Activity $activity, User $host): void
    {
        $activity->forceFill(['due_at' => now()])->save();

        $activity->group->record($host, GroupEvent::TYPE_ACTIVITIES, 'Closed', $activity->title, $activity->group->path("activities/{$activity->id}"), ' early');
    }

    /** Stops it for every Unit. It stays in the list as Cancelled. */
    public function cancel(Activity $activity, User $host): void
    {
        $activity->forceFill(['cancelled_at' => now()])->save();

        $activity->group->record($host, GroupEvent::TYPE_ACTIVITIES, 'Cancelled', $activity->title, $activity->group->path("activities/{$activity->id}"));
    }

    /** Publishes one Unit's results: its members see their scores and the Unit leaderboard updates. */
    public function publishResults(Activity $activity, int $unitId, User $host): void
    {
        $activity->units()->updateExistingPivot($unitId, ['results_published_at' => now()]);

        $unitName = $activity->units()->whereKey($unitId)->value('name');
        $activity->group->record($host, GroupEvent::TYPE_ACTIVITIES, 'Published results of', $activity->title, $activity->group->path("activities/{$activity->id}"), " for {$unitName}");
    }

    /** The activity's columns from the form. "Publish now" opens it right away. */
    private function attributes(array $data): array
    {
        $guided = $data['delivery_method'] === Activity::METHOD_GUIDED;
        $hostMaterial = $guided && ($data['material_provider'] ?? null) === Activity::PROVIDER_HOST;

        return [
            'title' => $data['title'],
            'instructions' => $data['instructions'] ?? null,
            'time_limit_minutes' => $data['time_limit_minutes'],
            'delivery_method' => $data['delivery_method'],
            'delivery_goal' => $guided ? $data['delivery_goal'] : null,
            'material_provider' => $guided ? $data['material_provider'] : null,
            'material_id' => $hostMaterial ? $data['material_id'] : null,
            'sections' => $hostMaterial ? ($data['sections'] ?? []) : null,
            'topic' => $guided ? null : ($data['topic'] ?? null),
            'questions' => $guided ? null : $data['questions'],
            'criteria' => $data['criteria'],
            // Saved in UTC whatever offset the form sent.
            'opens_at' => $data['release'] === 'now' ? now() : CarbonImmutable::parse($data['opens_at'])->utc(),
            'due_at' => CarbonImmutable::parse($data['due_at'])->utc(),
            'attempts' => $data['attempts'],
            'notify' => $data['notify'],
        ];
    }
}
