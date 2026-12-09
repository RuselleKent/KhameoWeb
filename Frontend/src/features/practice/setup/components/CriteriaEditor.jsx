// FRONTEND ONLY: no backend calls. The four-pillar weight editor shared by the setup's Criteria step and the
// Template Library's criteria template pop-up, so both edit criteria templates the same way.

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../../../lib/utils';
import Pill from '../../../groups/components/Pill';
import Stepper from '../../../groups/components/Stepper';
import Toggle from '../../../groups/components/Toggle';
import { factorTotal, spreadEvenly } from '../../../groups/pages/activity/activitySetup';
import { pillarTotal } from '../setupDraft';

// Bar colour for each pillar (same as group activities).
const PILLAR_COLORS = {
    content: 'bg-brand-dark text-white',
    delivery: 'bg-[#3E8F86] text-white',
    structure: 'bg-accent text-ink',
    engagement: 'bg-[#A9C7C3] text-ink',
};

/**
 * The total badge, the weight bar and one row per pillar. Every change calls onChange with the new pillars.
 *
 * <PillarsEditor pillars={pillars} onChange={setPillars} />
 */
export default function PillarsEditor({ pillars, onChange }) {
    const [openPillar, setOpenPillar] = useState(null);
    const total = pillarTotal(pillars);

    function updatePillar(pillarId, update) {
        onChange(pillars.map((pillar) => (pillar.id === pillarId ? { ...pillar, ...update } : pillar)));
    }

    function updateFactor(pillar, factorId, update) {
        const factors = pillar.factors.map((factor) => (factor.id === factorId ? { ...factor, ...update } : factor));
        // Turning a factor on or off shares the weight evenly again.
        updatePillar(pillar.id, { factors: 'on' in update ? spreadEvenly(factors) : factors });
    }

    return (
        <>
            <span
                className={cn(
                    'mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold',
                    total === 100 ? 'bg-success-soft text-success' : 'bg-[#FBE4E2] text-danger',
                )}
            >
                Total {total}%{total !== 100 && ' · must add up to 100%'}
            </span>

            <WeightBar pillars={pillars} className="mt-4 h-8 text-[11px]" />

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
            </div>
        </>
    );
}

/** The coloured bar of pillar weights. `compact` shows letters (C 30) instead of names. */
export function WeightBar({ pillars, compact = false, className }) {
    return (
        <div className={cn('flex overflow-hidden rounded-lg font-semibold', className)}>
            {pillars.map((pillar) => (
                <span
                    key={pillar.id}
                    style={{ flexGrow: pillar.weight }}
                    title={`${pillar.name} ${pillar.weight}%`}
                    className={cn('grid min-w-0 place-items-center truncate px-1', PILLAR_COLORS[pillar.id])}
                >
                    {pillar.weight > 0 &&
                        (compact ? `${pillar.short} ${pillar.weight}` : `${pillar.name} ${pillar.weight}%`)}
                </span>
            ))}
        </div>
    );
}

/** One pillar: name, factor count, weight, and its factors when opened. */
function PillarRow({ pillar, open, onToggleOpen, onWeightChange, onFactorChange }) {
    const onCount = pillar.factors.filter((factor) => factor.on).length;
    const factorSum = factorTotal(pillar);

    return (
        <section className={cn('rounded-xl border bg-white', open ? 'border-brand' : 'border-divider')}>
            <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                <h3 className="text-base text-ink">{pillar.name}</h3>
                <Pill>{onCount} factors</Pill>
                {factorSum !== 100 && <Pill tone="danger">Factors {factorSum}%</Pill>}
                <div className="ml-auto flex items-center gap-3">
                    <Stepper value={pillar.weight} onChange={onWeightChange} label={`${pillar.name} weight`} />
                    <button
                        type="button"
                        aria-expanded={open}
                        onClick={onToggleOpen}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-line px-3 text-xs font-semibold text-ink hover:bg-canvas"
                    >
                        {open ? 'Hide factors' : 'Adjust factors'}
                        <ChevronDown
                            aria-hidden="true"
                            className={cn('size-3.5 transition-transform', open && 'rotate-180')}
                        />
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
                                    <p className={cn('text-sm', factor.on ? 'text-ink' : 'text-muted')}>
                                        {factor.name}
                                    </p>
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
