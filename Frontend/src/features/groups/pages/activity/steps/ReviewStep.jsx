// Step 6 of "Create a group activity": the summary, and "Publish now" / "Schedule release",
// which saves the activity through CreateActivity's `onFinish` (createActivity() in activities.api.js).

import { CalendarDays, Clock } from 'lucide-react';
import Button from '../../../../../components/ui/Button';
import ChoiceChip from '../../../components/ChoiceChip';
import OptionCard from '../../../components/OptionCard';
import Panel from '../../../components/Panel';
import Toggle from '../../../components/Toggle';
import FieldError from '../../../../../components/ui/FieldError';
import { NOTIFY_OPTIONS, formatDateTime } from '../activitySetup';

const fieldClass =
    'h-11 rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none focus:border-brand';

/** A summary of the setup on the left, and how to release it on the right. */
export default function ReviewStep({
    activity,
    change,
    onEdit,
    onFinish,
    units: groupUnits,
    saving,
    saveError,
    editing,
    needsApproval,
    canSaveTemplate,
}) {
    const { schedule, delivery, content } = activity;
    const units = groupUnits.filter((unit) => activity.unitIds.includes(unit.id));
    const memberTotal = units.reduce((total, unit) => total + unit.memberCount, 0);
    const scheduled = schedule.release === 'scheduled';

    const criteria = [
        ...activity.pillars.map((pillar) => `${pillar.short}${pillar.weight}`),
        ...activity.custom.map((item) => `${item.name || 'Custom'} ${item.weight}`),
    ].join(' · ');

    const deliveryText =
        delivery.method === 'practice'
            ? `Practice question · ${content.questions.length} questions`
            : [
                  'Guided',
                  delivery.goal === 'visual' ? 'Visual outlines' : 'Memorized scripts',
                  content.provider === 'host' ? `${content.sections.length} sections` : 'Members upload their own',
              ].join(' · ');

    const rows = [
        ['Title', activity.title],
        ['Time limit', `${activity.timeLimit} min`],
        ['Units', `${units.map((unit) => unit.name).join(', ')} · ${memberTotal} members`],
        [
            'Opens → locks',
            `${scheduled ? formatDateTime(schedule.releaseDate, schedule.releaseTime) : 'When published'} → ${formatDateTime(schedule.dueDate, schedule.dueTime)}`,
        ],
        ['Criteria', criteria],
        ['Delivery', deliveryText],
        ['Attempts', `${schedule.attempts} ${schedule.attempts === 1 ? 'take' : 'takes'}`],
    ];

    function setSchedule(update) {
        change({ schedule: { ...schedule, ...update } });
    }

    function toggleNotify(option) {
        const notify = activity.notify.includes(option)
            ? activity.notify.filter((item) => item !== option)
            : [...activity.notify, option];
        change({ notify });
    }

    return (
        <div className="grid grid-cols-2 items-start gap-4">
            <Panel title="Your activity">
                <dl className="mt-3 divide-y divide-divider text-sm">
                    {rows.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-6 py-3">
                            <dt className="text-muted">{label}</dt>
                            <dd className="text-right font-semibold text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
                <Button variant="secondary" size="sm" className="mt-3" onClick={onEdit}>
                    Edit setup
                </Button>
            </Panel>

            <div>
                {canSaveTemplate && (
                <div className="mb-3 flex items-center gap-3 text-sm text-ink">
                    <Toggle
                        checked={activity.saveAsTemplate}
                        onChange={(saveAsTemplate) => change({ saveAsTemplate })}
                        label="Save as template"
                    />
                    Save as template · the original never changes when others use a copy
                </div>
                )}

                <Panel title="Publish now or schedule the release?">
                    <div role="radiogroup" className="mt-3 flex flex-col gap-3">
                        <OptionCard
                            selected={!scheduled}
                            onSelect={() => setSchedule({ release: 'now' })}
                            title="Publish now"
                            description="Opens for members as soon as you publish."
                        />
                        <OptionCard
                            selected={scheduled}
                            onSelect={() => setSchedule({ release: 'scheduled' })}
                            title="Schedule release"
                            description="Shows as Scheduled until it opens. Locks at the deadline, no late submissions."
                        />
                    </div>

                    {scheduled && (
                        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
                            <Clock aria-hidden="true" className="size-5 text-ink" />
                            <label className="flex items-center gap-2">
                                Time
                                <input
                                    type="time"
                                    value={schedule.releaseTime}
                                    onChange={(event) => setSchedule({ releaseTime: event.target.value })}
                                    className={fieldClass}
                                />
                            </label>
                            <CalendarDays aria-hidden="true" className="ml-3 size-5 text-ink" />
                            <label className="flex items-center gap-2">
                                Date
                                <input
                                    type="date"
                                    value={schedule.releaseDate}
                                    onChange={(event) => setSchedule({ releaseDate: event.target.value })}
                                    className={fieldClass}
                                />
                            </label>
                        </div>
                    )}

                    <h3 className="mt-5 text-base text-ink">Notify members</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {NOTIFY_OPTIONS.map((option) => (
                            <ChoiceChip
                                key={option}
                                selected={activity.notify.includes(option)}
                                onClick={() => toggleNotify(option)}
                            >
                                {option}
                            </ChoiceChip>
                        ))}
                    </div>

                    {saveError && <FieldError className="mt-4">{saveError}</FieldError>}

                    <Button size="block" className="mt-5" onClick={onFinish} loading={saving} loadingText="Saving…">
                        {needsApproval
                            ? 'Send for approval'
                            : editing
                              ? 'Save changes'
                              : scheduled
                                ? 'Schedule release'
                                : 'Publish now'}
                    </Button>
                </Panel>
            </div>
        </div>
    );
}