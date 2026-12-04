// Step 1 of "Create a group activity". `units` are the group's open Units (from getActivitySetup()).

import { Check } from 'lucide-react';
import { cn } from '../../../../../lib/utils';
import ChoiceChip from '../../../components/ChoiceChip';
import Panel from '../../../components/Panel';
import { TIME_LIMITS } from '../activitySetup';

const fieldClass =
    'w-full rounded-xl border border-divider bg-white px-4 py-3 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand';

/** Title, instructions, time limit, and which Units get the activity. */
export default function BasicsStep({ activity, change, units }) {
    const selectedUnits = units.filter((unit) => activity.unitIds.includes(unit.id));
    const memberTotal = selectedUnits.reduce((total, unit) => total + unit.memberCount, 0);

    function toggleUnit(unitId) {
        const unitIds = activity.unitIds.includes(unitId)
            ? activity.unitIds.filter((id) => id !== unitId)
            : [...activity.unitIds, unitId];
        change({ unitIds });
    }

    return (
        <Panel>
            <label className="block">
                <span className="text-sm font-semibold text-ink">Activity title</span>
                <input
                    value={activity.title}
                    onChange={(event) => change({ title: event.target.value })}
                    placeholder="e.g. Persuasive speech · Round 2"
                    className={cn(fieldClass, 'mt-2')}
                />
            </label>

            <label className="mt-6 block">
                <span className="text-base font-semibold text-ink">Instructions for members</span>
                <span className="mt-1 block text-xs text-muted">Shown on the activity card and before members start.</span>
                <textarea
                    value={activity.instructions}
                    onChange={(event) => change({ instructions: event.target.value })}
                    rows={3}
                    className={cn(fieldClass, 'mt-3 resize-none')}
                />
            </label>

            <p className="mt-6 text-sm font-semibold text-ink">Time limit</p>
            <div className="mt-2 flex flex-wrap gap-2">
                {TIME_LIMITS.map((minutes) => (
                    <ChoiceChip
                        key={minutes}
                        selected={activity.timeLimit === minutes}
                        onClick={() => change({ timeLimit: minutes })}
                    >
                        {minutes} min
                    </ChoiceChip>
                ))}
            </div>

            <h3 className="mt-6 text-base text-ink">Assign to Units</h3>
            <p className="mt-1 text-xs text-muted">
                Tick every Unit that gets this activity. Each Unit gets its own copy and leaderboard.
            </p>

            {units.length === 0 && (
                <p className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-xs text-[#B84A0F]">
                    This group has no open Units yet. Create one on the Units tab first.
                </p>
            )}

            <div className="mt-3 flex flex-col gap-2">
                {units.map((unit) => {
                    const checked = activity.unitIds.includes(unit.id);

                    return (
                        <label
                            key={unit.id}
                            className={cn(
                                'flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors',
                                checked ? 'border-brand/30 bg-brand-soft' : 'border-divider bg-white hover:border-line',
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleUnit(unit.id)}
                                className="peer sr-only"
                            />
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'grid size-5 shrink-0 place-items-center rounded-md border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-accent',
                                    checked ? 'border-brand bg-brand text-white' : 'border-line bg-white',
                                )}
                            >
                                {checked && <Check className="size-3.5" />}
                            </span>
                            <span>
                                <span className="block text-sm font-semibold text-ink">{unit.name}</span>
                                <span className="block text-xs text-muted">
                                    {unit.memberCount} members · {unit.coach ? `Coach ${unit.coach}` : 'no Coach yet'} ·{' '}
                                    {unit.coHost ? `Co-Host ${unit.coHost}` : 'no Co-Host yet'}
                                </span>
                            </span>
                        </label>
                    );
                })}
            </div>

            <p
                className={cn(
                    'mt-3 rounded-xl px-4 py-3 text-xs',
                    selectedUnits.length ? 'bg-brand-soft text-brand-dark' : 'bg-accent-soft text-[#B84A0F]',
                )}
            >
                {selectedUnits.length
                    ? `${selectedUnits.length} ${selectedUnits.length === 1 ? 'Unit' : 'Units'} selected · ${memberTotal} members will get this activity.`
                    : 'Pick at least one Unit to continue.'}
            </p>
        </Panel>
    );
}