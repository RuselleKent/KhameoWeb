<?php

namespace App\Http\Requests\Groups;

use App\Models\Activity;
use App\Models\Group;
use App\Models\Unit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * POST /api/groups/{group}/activities and PUT /api/groups/{group}/activities/{activity}
 * (docs/api-activities.md section 4). The whole "New activity" wizard in one request.
 */
class SaveActivityRequest extends FormRequest
{
    public const PILLARS = ['content', 'delivery', 'structure', 'engagement'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var Group $group */
        $group = $this->route('group');

        if ($group->isPublic()) {
            return $this->publicRules($group);
        }
        $guided = $this->input('delivery_method') === Activity::METHOD_GUIDED;
        $hostMaterial = $guided && $this->input('material_provider') === Activity::PROVIDER_HOST;
        $scheduled = $this->input('release') === 'scheduled';

        return [
            // Basics
            'title' => ['required', 'string', 'max:120'],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'time_limit_minutes' => ['required', 'integer', Rule::in(Activity::TIME_LIMITS)],
            'unit_ids' => ['required', 'array', 'min:1'],
            'unit_ids.*' => [
                'integer',
                'distinct',
                Rule::exists('units', 'id')->where('group_id', $group->id)->where('status', Unit::STATUS_ACTIVE),
            ],

            // Criteria (totals are checked in after())
            'criteria' => ['required', 'array'],
            'criteria.pillars' => ['required', 'array', 'size:4'],
            'criteria.pillars.*.id' => ['required', 'distinct', Rule::in(self::PILLARS)],
            'criteria.pillars.*.name' => ['required', 'string', 'max:40'],
            'criteria.pillars.*.weight' => ['required', 'integer', 'between:0,100'],
            'criteria.pillars.*.factors' => ['required', 'array', 'min:1'],
            'criteria.pillars.*.factors.*.id' => ['required', 'string', 'max:40'],
            'criteria.pillars.*.factors.*.name' => ['required', 'string', 'max:80'],
            'criteria.pillars.*.factors.*.description' => ['nullable', 'string', 'max:300'],
            'criteria.pillars.*.factors.*.weight' => ['required', 'integer', 'between:0,100'],
            'criteria.pillars.*.factors.*.on' => ['required', 'boolean'],
            'criteria.custom' => ['present', 'array', 'max:5'],
            'criteria.custom.*.id' => ['required', 'string', 'max:40'],
            'criteria.custom.*.name' => ['required', 'string', 'max:80'],
            'criteria.custom.*.description' => ['nullable', 'string', 'max:300'],
            'criteria.custom.*.weight' => ['required', 'integer', 'between:0,100'],

            // Delivery
            'delivery_method' => ['required', Rule::in([Activity::METHOD_GUIDED, Activity::METHOD_PRACTICE])],
            'delivery_goal' => [Rule::requiredIf($guided), 'nullable', Rule::in([Activity::GOAL_VISUAL, Activity::GOAL_MEMORIZED])],

            // Content
            'material_provider' => [Rule::requiredIf($guided), 'nullable', Rule::in([Activity::PROVIDER_HOST, Activity::PROVIDER_MEMBERS])],
            'material_id' => [
                Rule::requiredIf($hostMaterial),
                'nullable',
                'integer',
                Rule::exists('activity_materials', 'id')->where('group_id', $group->id),
            ],
            'sections' => ['nullable', 'array', 'max:30'],
            'sections.*.title' => ['required', 'string', 'max:80'],
            'sections.*.from' => ['required', 'integer', 'min:1'],
            'sections.*.to' => ['required', 'integer', 'gte:sections.*.from'],
            'sections.*.minutes' => ['required', 'integer', 'between:1,60'],
            'topic' => ['nullable', 'string', 'max:200'],
            'questions' => [Rule::requiredIf(! $guided), 'nullable', 'array', 'max:20'],
            'questions.*' => ['required', 'string', 'max:300'],

            // Schedule and rules
            'release' => ['required', Rule::in(['now', 'scheduled'])],
            'opens_at' => ['required_if:release,scheduled', 'nullable', 'date', 'after:now'],
            'due_at' => ['required', 'date', 'after:now', ...($scheduled ? ['after:opens_at'] : [])],
            'attempts' => ['required', 'integer', 'between:1,'.Activity::MAX_ATTEMPTS],
            'notify' => ['present', 'array'],
            'notify.*' => [Rule::in(Activity::NOTIFY_OPTIONS)],
            'save_as_template' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'unit_ids.required' => 'Pick at least one Unit.',
            'material_id.required' => 'Upload the activity material.',
            'questions.required' => 'Add at least one question.',
            'questions.*.required' => 'Write the question or remove it.',
            'slot_count.max' => 'Slots can’t be more than half the group’s members.',
            'opens_at.after' => 'The release time has to be in the future.',
            'due_at.after' => 'The due date has to be after the release.',
        ];
    }

    /**
     * A public group's activity (docs/api-public-groups.md section 2): 1–3 questions, think and answer time,
     * attempts, slots (up to half the group) and the due date. `send` false keeps it as a draft.
     */
    private function publicRules(Group $group): array
    {
        return [
            'title' => ['required', 'string', 'max:60'],
            'questions' => ['required', 'array', 'min:1', 'max:'.Activity::MAX_QUESTIONS],
            'questions.*' => ['required', 'string', 'max:150'],
            'think_seconds' => ['required', 'integer', Rule::in(Activity::THINK_SECONDS)],
            'answer_seconds' => ['required', 'integer', Rule::in(Activity::ANSWER_SECONDS)],
            'attempts' => ['required', 'integer', 'between:1,'.Activity::MAX_ATTEMPTS],
            'slot_count' => ['required', 'integer', 'min:1', 'max:'.$group->maxSlots()],
            'waitlist_enabled' => ['required', 'boolean'],
            'due_at' => ['required', 'date', 'after:now'],
            'send' => ['required', 'boolean'],
        ];
    }

    /** Criteria add up to 100%, and each pillar's scored factors add up to 100%. */
    public function after(): array
    {
        if ($this->route('group')->isPublic()) {
            return [];
        }

        return [
            function (Validator $validator) {
                $pillars = $this->input('criteria.pillars');
                $custom = $this->input('criteria.custom', []);

                if ($validator->errors()->has('criteria*') || ! is_array($pillars)) {
                    return;
                }

                $total = array_sum(array_column($pillars, 'weight')) + array_sum(array_column($custom, 'weight'));

                if ($total !== 100) {
                    $validator->errors()->add('criteria', 'Criteria must add up to 100%.');
                }

                foreach ($pillars as $pillar) {
                    $on = array_filter($pillar['factors'] ?? [], fn ($factor) => ! empty($factor['on']));

                    if (array_sum(array_column($on, 'weight')) !== 100) {
                        $validator->errors()->add('criteria', "{$pillar['name']} factors must add up to 100%.");
                    }
                }
            },
        ];
    }
}
