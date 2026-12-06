<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\UpdateGroupProfileRequest;
use App\Models\Group;
use App\Models\GroupEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * History & settings → Group profile (docs/api-group-settings.md section 1): name, tagline, description,
 * category, cover and logo. Only the Primary Host changes it; everyone in the group sees the images.
 */
class GroupProfileController extends Controller
{
    /** Where group images are kept (not public: they're served through images() to members only). */
    private const DISK = 'local';

    /** GET /api/groups/{group}/profile */
    public function show(Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        return response()->json($this->profile($group));
    }

    /** POST /api/groups/{group}/profile (multipart) */
    public function update(UpdateGroupProfileRequest $request, Group $group): JsonResponse
    {
        Gate::authorize('manage', $group);

        $group->fill($request->safe()->only(['name', 'tagline', 'description', 'category']));

        foreach (['cover', 'logo'] as $kind) {
            $column = "{$kind}_path";

            if ($request->hasFile($kind)) {
                $this->deleteImage($group->{$column});
                $group->{$column} = $this->storeImage($group, $kind, $request->file($kind));
            } elseif ($request->boolean("remove_{$kind}")) {
                $this->deleteImage($group->{$column});
                $group->{$column} = null;
            }
        }

        $changed = $group->isDirty();
        $group->profile_updated_by = $request->user()->id;
        $group->profile_updated_at = now();
        $group->save();

        if ($changed) {
            $group->record($request->user(), GroupEvent::TYPE_SETTINGS, 'Updated the group profile');
        }

        return response()->json($this->profile($group->fresh()));
    }

    /** GET /api/groups/{group}/images/{kind}: the cover or logo, for anyone in the group. */
    public function image(Group $group, string $kind): StreamedResponse
    {
        Gate::authorize('view', $group);

        $path = $kind === 'logo' ? $group->logo_path : $group->cover_path;
        abort_unless($path && Storage::disk(self::DISK)->exists($path), 404);

        return Storage::disk(self::DISK)->response($path, null, ['Cache-Control' => 'private, max-age=86400']);
    }

    private function profile(Group $group): array
    {
        $group->loadMissing('profileEditor');

        return [
            'name' => $group->name,
            'tagline' => $group->tagline ?? '',
            'description' => $group->description ?? '',
            'category' => $group->category ?? Group::CATEGORIES[0],
            'categories' => Group::CATEGORIES,
            'cover_url' => $group->imageUrl('cover'),
            'logo_url' => $group->imageUrl('logo'),
            'privacy' => $group->privacy,
            'kind' => $group->kind,
            'member_count' => $group->members()->active()->count(),
            'updated_at' => $group->profile_updated_at?->toIso8601String(),
            'updated_by' => $group->profileEditor?->name,
        ];
    }

    private function storeImage(Group $group, string $kind, UploadedFile $file): string
    {
        return $file->storeAs("group-images/{$group->id}", $kind.'-'.now()->timestamp.'.'.$file->extension(), self::DISK);
    }

    private function deleteImage(?string $path): void
    {
        if ($path) {
            Storage::disk(self::DISK)->delete($path);
        }
    }
}
