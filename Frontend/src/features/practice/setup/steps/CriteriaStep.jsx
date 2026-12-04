// FRONTEND ONLY: no backend yet (criteria templates in setup.api.js answer from sample data).
// Solo Practice setup step 2 (/practice/new/setup/criteria): how your practice is scored. Start from the
// default weights or one of your criteria templates, or change the four pillars and their factors yourself
// (that makes it Custom, which you can save as a new template). There are no hand-graded custom criteria
// in Solo Practice: nobody grades by hand, so AI scores the four pillars only.

import { useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Modal from '../../../groups/components/Modal';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import Stepper from '../../../groups/components/Stepper';
import Toggle from '../../../groups/components/Toggle';
import { factorTotal, spreadEvenly } from '../../../groups/pages/activity/activitySetup';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import { deleteCriteriaTemplate, getCriteriaTemplates, saveCriteriaTemplate } from '../setup.api';
import { pillarTotal, SOLO_DEFAULT_PILLARS } from '../setupDraft';

// Bar colour for each pillar (same as group activities).
const PILLAR_COLORS = {
    content: 'bg-brand-dark text-white',
    delivery: 'bg-[#3E8F86] text-white',
    structure: 'bg-accent text-ink',
    engagement: 'bg-[#A9C7C3] text-ink',
};

const DEFAULT_OPTION = { id: 'default', name: 'Default', pillars: SOLO_DEFAULT_PILLARS };

export default function CriteriaStep() {
    const { draft, change } = useOutletContext();
    const { data: templates, setData: setTemplates, loading, error, reload } = useLoad(getCriteriaTemplates);
    const [openPillar, setOpenPillar] = useState(null);
    const [replacing, setReplacing] = useState(null); // the option waiting for "Replace your custom weights?"
    const [saveOpen, setSaveOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [deleteFailed, setDeleteFailed] = useState(false);

    const { pillars, criteria } = draft;
    const total = pillarTotal(pillars);
    const isCustom = criteria.source === 'custom';

    /** Picks the default or a template: its weights replace the current ones. */
    function apply(option) {
        setReplacing(null);
        change({
            pillars: structuredClone(option.pillars),
            criteria:
                option.id === 'default'
                    ? { source: 'default', templateId: null, name: 'Default', basedOn: null }
                    : { source: 'template', templateId: option.id, name: option.name, basedOn: null },
        });
    }

    /** Asks first when picking would throw away your own changes. */
    function pick(option) {
        if (isCustom) setReplacing(option);
        else apply(option);
    }

    /** Any change to the weights makes it Custom (remembering what it started from). */
    function edit(nextPillars) {
        change({
            pillars: nextPillars,
            criteria: isCustom
                ? criteria
                : { source: 'custom', templateId: null, name: 'Custom', basedOn: criteria.name },
        });
    }

    function updatePillar(pillarId, update) {
        edit(pillars.map((pillar) => (pillar.id === pillarId ? { ...pillar, ...update } : pillar)));
    }

    function updateFactor(pillar, factorId, update) {
        const factors = pillar.factors.map((factor) => (factor.id === factorId ? { ...factor, ...update } : factor));
        // Turning a factor on or off shares the weight evenly again.
        updatePillar(pillar.id, { factors: 'on' in update ? spreadEvenly(factors) : factors });
    }

    async function confirmDelete() {
        setDeleteBusy(true);
        setDeleteFailed(false);
        try {
            await deleteCriteriaTemplate(deleting.id);
            setTemplates((list) => list.filter((template) => template.id !== deleting.id));
            // Weights already loaded from it stay; they just aren't linked to a template any more.
            if (criteria.templateId === deleting.id) {
                change({ criteria: { source: 'custom', templateId: null, name: 'Custom', basedOn: deleting.name } });
            }
        } catch {
            setDeleteFailed(true);
        } finally {
            setDeleteBusy(false);
            setDeleting(null);
        }
    }

    return (
        <div className="space-y-4">
            <Panel
                title="Start from"
                subtitle="Use the default weights or one of your criteria templates. Changing any weight below makes it your own (Custom)."
            >
                {deleteFailed && (
                    <Alert variant="error" className="mt-3">
                        Couldn’t delete that template. Try again.
                    </Alert>
                )}
                <LoadState loading={loading} error={error} onRetry={reload}>
                    <div
                        role="radiogroup"
                        aria-label="Criteria"
                        className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3"
                    >
                        <OptionCard
                            title="Default"
                            detail="Balanced weights for most presentations."
                            pillars={SOLO_DEFAULT_PILLARS}
                            selected={criteria.source === 'default'}
                            onSelect={() => pick(DEFAULT_OPTION)}
                        />
                        {templates?.map((template) => (
                            <OptionCard
                                key={template.id}
                                title={template.name}
                                detail="Your template"
                                pillars={template.pillars}
                                selected={criteria.source === 'template' && criteria.templateId === template.id}
                                onSelect={() => pick(template)}
                                onDelete={() => setDeleting(template)}
                            />
                        ))}
                        <OptionCard
                            title="Custom"
                            detail={
                                isCustom
                                    ? `Your own weights${criteria.basedOn ? `, from ${criteria.basedOn}` : ''}.`
                                    : 'Change any weight below to build your own.'
                            }
                            pillars={isCustom ? pillars : null}
                            selected={isCustom}
                            onSelect={() => edit(pillars)}
                        />
                    </div>
                </LoadState>
            </Panel>

            <Panel
                title="Evaluation criteria"
                subtitle="AI scores your practice on these four pillars. Adjust their weights and the factors under each."
                action={
                    <Button
                        variant="neutral"
                        size="sm"
                        disabled={!isCustom || total !== 100}
                        onClick={() => setSaveOpen(true)}
                    >
                        Save as template
                    </Button>
                }
            >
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

                <p className="mt-4 text-xs text-muted">
                    These criteria stay the same for this session, so you can compare your scores over time.
                </p>
            </Panel>

            <ConfirmDialog
                open={Boolean(replacing)}
                title="Replace your custom weights?"
                confirmLabel={`Use ${replacing?.name ?? ''}`}
                variant="primary"
                onConfirm={() => apply(replacing)}
                onCancel={() => setReplacing(null)}
            >
                Your changes to the weights will be lost. Save them as a template first if you want to keep them.
            </ConfirmDialog>

            <ConfirmDialog
                open={Boolean(deleting)}
                title="Delete this criteria template?"
                confirmLabel="Delete template"
                loading={deleteBusy}
                loadingText="Deleting…"
                onConfirm={confirmDelete}
                onCancel={() => setDeleting(null)}
            >
                “{deleting?.name}” will be removed from your criteria templates. Sessions that used it keep their
                scores.
            </ConfirmDialog>

            <Modal
                open={saveOpen}
                onClose={() => setSaveOpen(false)}
                label="Save as criteria template"
                className="max-w-[420px]"
            >
                <SaveTemplateForm
                    pillars={pillars}
                    onCancel={() => setSaveOpen(false)}
                    onSaved={(template) => {
                        setTemplates((list) => [template, ...(list ?? [])]);
                        change({
                            criteria: {
                                source: 'template',
                                templateId: template.id,
                                name: template.name,
                                basedOn: null,
                            },
                        });
                        setSaveOpen(false);
                    }}
                />
            </Modal>
        </div>
    );
}

/** One choice under "Start from": name, a small weight bar, and a delete button for your own templates. */
function OptionCard({ title, detail, pillars, selected, onSelect, onDelete }) {
    return (
        <div
            className={cn(
                'relative rounded-xl border p-4 transition-colors',
                selected ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:bg-canvas',
            )}
        >
            <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={onSelect}
                className="block w-full pr-6 text-left"
            >
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    {selected && <Check aria-hidden="true" className="size-4 text-brand" />}
                    {title}
                </span>
                <span className="mt-0.5 block text-xs text-muted">{detail}</span>
                {pillars && <WeightBar pillars={pillars} compact className="mt-3 h-5 text-[10px]" />}
            </button>
            {onDelete && (
                <button
                    type="button"
                    aria-label={`Delete ${title}`}
                    onClick={onDelete}
                    className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-lg text-muted hover:bg-white hover:text-danger"
                >
                    <X aria-hidden="true" className="size-4" />
                </button>
            )}
        </div>
    );
}

/** The coloured bar of pillar weights. `compact` shows letters (C 30) instead of names. */
function WeightBar({ pillars, compact = false, className }) {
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
            <div className="flex items-center gap-3 px-4 py-3">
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

/** Name the template and save it. Mounted only while the pop-up is open, so it starts empty each time. */
function SaveTemplateForm({ pillars, onCancel, onSaved }) {
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        if (!name.trim()) return;
        setSaving(true);
        setError('');
        try {
            onSaved(await saveCriteriaTemplate({ name: name.trim(), pillars }));
        } catch (failure) {
            setError(failure.response?.data?.errors?.name?.[0] ?? 'Couldn’t save the template. Try again.');
            setSaving(false);
        }
    }

    return (
        <form onSubmit={submit}>
            <h2 className="pr-8 text-lg text-ink">Save as criteria template</h2>
            <p className="mt-1 text-sm text-muted">Use these weights again in your next sessions.</p>
            <label className="mt-4 block text-xs font-semibold text-ink">
                Template name
                <input
                    autoFocus
                    value={name}
                    maxLength={40}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Thesis defense focus"
                    className="mt-1.5 h-10 w-full rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand"
                />
            </label>
            {error && <FieldError className="mt-2">{error}</FieldError>}
            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={!name.trim()} loading={saving} loadingText="Saving…">
                    Save template
                </Button>
            </div>
        </form>
    );
}