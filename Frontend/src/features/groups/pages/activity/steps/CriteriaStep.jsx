// FRONTEND ONLY: step 2 of "Create a group activity". Weights change on this screen only.
// "Save as template" isn't connected to the backend yet.

import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import Button from '../../../../../components/ui/Button';
import { cn } from '../../../../../lib/utils';
import Panel from '../../../components/Panel';
import Pill from '../../../components/Pill';
import Stepper from '../../../components/Stepper';
import Toggle from '../../../components/Toggle';
import {
    DEFAULT_CUSTOM,
    DEFAULT_PILLARS,
    criteriaTotal,
    factorTotal,
    spreadEvenly,
} from '../activitySetup';

// Bar colour for each pillar, then for custom criteria.
const PILLAR_COLORS = {
    content: 'bg-brand-dark text-white',
    delivery: 'bg-[#3E8F86] text-white',
    structure: 'bg-accent text-ink',
    engagement: 'bg-[#A9C7C3] text-ink',
};
const CUSTOM_COLOR = 'bg-[#D7E5E2] text-ink';

/** The four pillars with their weights and factors, plus custom criteria graded by hand. */
export default function CriteriaStep({ activity, change }) {
    const { pillars, custom } = activity;
    const [openPillar, setOpenPillar] = useState(null);
    const [note, setNote] = useState('');

    const pillarSum = pillars.reduce((total, pillar) => total + pillar.weight, 0);
    const customSum = custom.reduce((total, item) => total + item.weight, 0);
    const total = criteriaTotal(pillars, custom);

    function updatePillar(pillarId, update) {
        change({ pillars: pillars.map((pillar) => (pillar.id === pillarId ? { ...pillar, ...update } : pillar)) });
    }

    function updateFactor(pillar, factorId, update) {
        const factors = pillar.factors.map((factor) => (factor.id === factorId ? { ...factor, ...update } : factor));
        // Turning a factor on or off shares the weight evenly again.
        updatePillar(pillar.id, { factors: 'on' in update ? spreadEvenly(factors) : factors });
    }

    function updateCustom(customId, update) {
        change({ custom: custom.map((item) => (item.id === customId ? { ...item, ...update } : item)) });
    }

    function addCustom() {
        change({ custom: [...custom, { id: `custom-${Date.now()}`, name: '', description: '', weight: 5 }] });
    }

    function resetToDefault() {
        change({ pillars: structuredClone(DEFAULT_PILLARS), custom: structuredClone(DEFAULT_CUSTOM) });
        setNote('');
    }

    return (
        <Panel
            title="Evaluation criteria"
            subtitle="Your four pillars stay. Adjust their weights and the factors under each."
        >
            <div className="mt-4 flex items-center justify-between gap-4">
                <span
                    className={cn(
                        'rounded-full px-3 py-1 text-xs font-semibold',
                        total === 100 ? 'bg-success-soft text-success' : 'bg-[#FBE4E2] text-danger',
                    )}
                >
                    Total {total}% · pillars {pillarSum}% + custom {customSum}%
                    {total !== 100 && ' · must add up to 100%'}
                </span>

                <div className="flex items-center gap-2">
                    {note && <span className="text-xs text-muted">{note}</span>}
                    <Button variant="neutral" size="sm" onClick={resetToDefault}>
                        Reset to default
                    </Button>
                    {/* FRONTEND ONLY: templates aren't saved anywhere yet. */}
                    <Button variant="neutral" size="sm" onClick={() => setNote('Template saved on this screen only.')}>
                        Save as template
                    </Button>
                </div>
            </div>

            <div className="mt-4 flex h-8 overflow-hidden rounded-lg text-[11px] font-semibold">
                {pillars.map((pillar) => (
                    <span
                        key={pillar.id}
                        style={{ flexGrow: pillar.weight }}
                        className={cn('grid min-w-0 place-items-center truncate px-2', PILLAR_COLORS[pillar.id])}
                    >
                        {pillar.weight > 0 && `${pillar.name} ${pillar.weight}%`}
                    </span>
                ))}
                {customSum > 0 && (
                    <span style={{ flexGrow: customSum }} className={cn('grid place-items-center truncate px-2', CUSTOM_COLOR)}>
                        Custom {customSum}%
                    </span>
                )}
            </div>

            <div className="mt-4 flex flex-col gap-3">
                {pillars.map((pillar) => (
                    <PillarRow
                        key={pillar.id}
                        pillar={pillar}
                        open={openPillar === pillar.id}
                        onToggleOpen={() => setOpenPillar(openPillar === pillar.id ? null : pillar.id)}
                        onWeightChange={(weight) => updatePillar(pillar.id, { weight })}
                        onFactorChange={(factorId, update) => updateFactor(pillar, factorId, update)}
                    />
                ))}

                <section className="rounded-xl border border-divider p-4">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="flex items-center gap-2 text-base text-ink">
                            Custom criteria <Pill tone="warning">Graded by hand · no AI</Pill>
                        </h3>
                        <span className="text-base font-semibold text-ink tabular-nums">{customSum}%</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                        Add your own criteria for this activity. The evaluator scores them manually.
                    </p>

                    <div className="mt-3 flex flex-col gap-2">
                        {custom.map((item) => (
                            <div key={item.id} className="flex items-center gap-4 rounded-xl bg-canvas px-4 py-3">
                                <div className="min-w-0 flex-1">
                                    <input
                                        value={item.name}
                                        onChange={(event) => updateCustom(item.id, { name: event.target.value })}
                                        placeholder="Criterion name"
                                        aria-label="Criterion name"
                                        className="w-full bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink/40"
                                    />
                                    <input
                                        value={item.description}
                                        onChange={(event) => updateCustom(item.id, { description: event.target.value })}
                                        placeholder="What the evaluator looks for"
                                        aria-label="Criterion description"
                                        className="mt-0.5 w-full bg-transparent text-xs text-muted outline-none placeholder:text-ink/40"
                                    />
                                </div>
                                <Stepper
                                    value={item.weight}
                                    onChange={(weight) => updateCustom(item.id, { weight })}
                                    label={item.name || 'custom criterion'}
                                    min={5}
                                />
                                <button
                                    type="button"
                                    onClick={() => change({ custom: custom.filter((other) => other.id !== item.id) })}
                                    className="text-xs font-semibold text-brand hover:underline"
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={addCustom}
                        className="mt-3 inline-flex h-8 items-center gap-1 rounded-lg bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand-soft/70"
                    >
                        <Plus aria-hidden="true" className="size-3.5" />
                        Add custom criterion
                    </button>
                </section>
            </div>

            <p className="mt-4 text-xs text-muted">
                Members see these criteria before they start. AI drafts the four pillar scores; custom criteria are
                graded by hand.
            </p>
        </Panel>
    );
}

/** One pillar: name, factor count, weight, and its factors when opened. */
function PillarRow({ pillar, open, onToggleOpen, onWeightChange, onFactorChange }) {
    const onCount = pillar.factors.filter((factor) => factor.on).length;
    const factorSum = factorTotal(pillar);

    return (
        <section className={cn('rounded-xl border bg-white', open ? 'border-brand' : 'border-divider')}>
            <div className="flex items-center gap-3 px-4 py-3">
                <h3 className="text-base text-ink">{pillar.name}</h3>
                <Pill>{onCount} factors</Pill>
                <div className="ml-auto flex items-center gap-3">
                    <Stepper value={pillar.weight} onChange={onWeightChange} label={`${pillar.name} weight`} />
                    <button
                        type="button"
                        aria-expanded={open}
                        onClick={onToggleOpen}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-line px-3 text-xs font-semibold text-ink hover:bg-canvas"
                    >
                        {open ? 'Hide factors' : 'Adjust factors'}
                        <ChevronDown aria-hidden="true" className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
                    </button>
                </div>
            </div>

            {open && (
                <div className="border-t border-divider px-4 pt-2 pb-4">
                    <p className={cn('text-xs', factorSum === 100 ? 'text-muted' : 'font-semibold text-danger')}>
                        Factor weights share 100% of {pillar.name}. Turning a factor off shares its weight across the
                        others.
                        {factorSum !== 100 && ` Right now they add up to ${factorSum}%.`}
                    </p>

                    <ul className="mt-2 divide-y divide-divider rounded-xl border border-divider">
                        {pillar.factors.map((factor) => (
                            <li key={factor.id} className="flex items-center gap-4 px-3 py-2.5">
                                <Toggle
                                    checked={factor.on}
                                    onChange={(on) => onFactorChange(factor.id, { on })}
                                    label={factor.name}
                                />
                                <div className="min-w-0 flex-1">
                                    <p className={cn('text-sm', factor.on ? 'text-ink' : 'text-muted')}>{factor.name}</p>
                                    <p className="text-xs text-muted">{factor.description}</p>
                                </div>
                                {factor.on ? (
                                    <Stepper
                                        value={factor.weight}
                                        onChange={(weight) => onFactorChange(factor.id, { weight })}
                                        label={factor.name}
                                        min={5}
                                    />
                                ) : (
                                    <span className="text-xs text-muted">Not scored</span>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}