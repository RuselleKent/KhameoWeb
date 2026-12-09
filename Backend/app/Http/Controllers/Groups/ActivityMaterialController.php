<?php

namespace App\Http\Controllers\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\StoreActivityMaterialRequest;
use App\Models\ActivityMaterial;
use App\Models\Group;
use App\Services\SlideCounter;
use App\Support\GroupViewer;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

/**
 * Uploading an activity's slides or document (docs/api-activities.md section 3). The activity is saved
 * later with the returned id.
 */
class ActivityMaterialController extends Controller
{
    /** POST /api/groups/{group}/activity-materials (multipart: file) */
    public function store(StoreActivityMaterialRequest $request, Group $group, SlideCounter $slides): JsonResponse
    {
        GroupViewer::for($group, $request->user())->authorize('create_activities', 'The Primary Host hasn’t let you create activities.');

        $file = $request->file('file');
        $path = $file->store("activity-materials/{$group->id}", ActivityMaterial::DISK);
        $mime = $file->getClientOriginalExtension() === 'pdf' ? SlideCounter::PDF : SlideCounter::PPTX;

        $material = $group->activityMaterials()->create([
            'uploaded_by' => $request->user()->id,
            'path' => $path,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $mime,
            'size_bytes' => $file->getSize(),
            'slide_count' => $slides->count(Storage::disk(ActivityMaterial::DISK)->path($path), $mime),
        ]);

        return response()->json([
            'id' => $material->id,
            'name' => $material->original_name,
            'slides' => $material->slide_count,
        ], 201);
    }
}
