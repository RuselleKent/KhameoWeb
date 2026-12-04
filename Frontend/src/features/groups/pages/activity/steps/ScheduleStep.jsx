// Step 5 of "Create a group activity". `units` are the group's open Units (from getActivitySetup()).

import { cn } from '../../../../../lib/utils';
import ChoiceChip from '../../../components/ChoiceChip';
import OptionCard from '../../../components/OptionCard';
import Panel from '../../../components/Panel';
import { ATTEMPT_OPTIONS } from '../activitySetup';

const fieldClass =
    'mt-1 h-11 w-full rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none focus:border-brand';

/** When it opens, when it locks, how many takes, and who evaluates. */
export default function ScheduleStep({ activity, change, units: groupUnits }) {
    const { schedule } = activity;
    const units = groupUnits.filter((unit) => activity.unitIds.includes(unit.id));

    function setSchedule(update) {
        change({ schedule: { ...schedule, ...update } });
    }

    return (
        <Panel>
            <Section title="Release" subtitle="When members can see and start this activity.">
                <div role="radiogroup" className="flex flex-col gap-3">
                    <OptionCard
                        selected={schedule.release === 'now'}
                        onSelect={() => setSchedule({ release: 'now' })}
                        title="Publish now"
                        description="Opens as soon as you publish. Members are notified."
                    />
                    <OptionCard
                        selected={schedule.release === 'scheduled'}
                        onSelect={() => setSchedule({ release: 'scheduled' })}
                        title="Schedule release"
                        description="Shows as Scheduled until the date and time below."
                    >
                        <DateTimeFields
                            date={schedule.releaseDate}
                            time={schedule.releaseTime}
                            onDate={(releaseDate) => setSchedule({ releaseDate })}
                            onTime={(releaseTime) => setSchedule({ releaseTime })}
                            dateLabel="Date"
                        />
                    </OptionCard>
                </div>
            </Section>

            <Section title="Deadline" subtitle="The activity locks at the deadline. No late submissions.">
                <DateTimeFields
                    date={schedule.dueDate}
                    time={schedule.dueTime}
                    onDate={(dueDate) => setSchedule({ dueDate })}
                    onTime={(dueTime) => setSchedule({ dueTime })}
                    dateLabel="Due date"
                />
                <p className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-xs text-[#B84A0F]">
                    At the deadline the activity moves to Locked. Members who did not submit get no score for it.
                    Results publish after evaluation.
                </p>
            </Section>

            <Section title="Attempts" subtitle="How many takes each member can record.">
                <div className="flex gap-2">
                    {ATTEMPT_OPTIONS.map((count) => (
                        <ChoiceChip
                            key={count}
                            selected={schedule.attempts === count}
                            onClick={() => setSchedule({ attempts: count })}
                        >
                            {count} {count === 1 ? 'take' : 'takes'}
                        </ChoiceChip>
                    ))}
                </div>
                <p className="mt-2 text-xs text-muted">Members pick their best take to submit. Only the submitted take is evaluated.</p>
            </Section>

            <Section title="Evaluator" subtitle="Who scores the submissions." last>
                <ul className="divide-y divide-divider rounded-xl border border-divider">
                    {units.map((unit) => (
                        <li key={unit.id} className="grid grid-cols-[180px_1fr_auto] gap-4 px-4 py-3 text-sm">
                            <span className="font-semibold text-ink">{unit.name}</span>
                            <span className="text-ink">{unit.coach ? `Coach · ${unit.coach}` : 'No Coach yet'}</span>
                            <span className="text-xs text-muted">
                                {unit.coHost ? `Co-Host ${unit.coHost} can also evaluate` : 'No Co-Host yet'}
                            </span>
                        </li>
                    ))}
                </ul>
                <p className="mt-2 text-xs text-muted">AI drafts scores for the four pillars. Any staff member can change a score; no reason needed.</p>
            </Section>
        </Panel>
    );
}

/** A titled block inside the step, with a divider under it. */
function Section({ title, subtitle, last = false, children }) {
    return (
        <section className={cn(!last && 'mb-6 border-b border-divider pb-6')}>
            <h3 className="text-base text-ink">{title}</h3>
            <p className="mt-1 mb-3 text-xs text-muted">{subtitle}</p>
            {children}
        </section>
    );
}

/** Date and time inputs side by side. */
function DateTimeFields({ date, time, onDate, onTime, dateLabel }) {
    return (
        <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-ink">
                {dateLabel}
                <input type="date" value={date} onChange={(event) => onDate(event.target.value)} className={fieldClass} />
            </label>
            <label className="text-xs font-semibold text-ink">
                Time
                <input type="time" value={time} onChange={(event) => onTime(event.target.value)} className={fieldClass} />
            </label>
        </div>
    );
}