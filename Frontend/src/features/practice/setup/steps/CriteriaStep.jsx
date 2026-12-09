// FRONTEND ONLY: no backend yet (criteria templates in setup.api.js answer from sample data).
// Solo Practice setup step 2 (/practice/new/setup/criteria): how your practice is scored. Start from the
// default weights or one of your criteria templates, or change the four pillars and their factors yourself
// (that makes it Custom, which you can save as a new template). There are no hand-graded custom criteria
// in Solo Practice: nobody grades by hand, so AI scores the four pillars only.

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Modal from '../../../groups/components/Modal';
import Panel from '../../../groups/components/Panel';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import { deleteCriteriaTemplate, getCriteriaTemplates, saveCriteriaTemplate } from '../setup.api';
import PillarsEditor, { WeightBar } from '../components/CriteriaEditor';
import { criteriaFromTemplate, pillarTotal, SOLO_DEFAULT_PILLARS } from '../setupDraft';

const DEFAULT_OPTION = { id: 'default', name: 'Default', pillars: SOLO_DEFAULT_PILLARS };

export default function CriteriaStep() {
    const { draft, change } = useOutletContext();
    const { data: templates, setData: setTemplates, loading, error, reload } = useLoad(getCriteriaTemplates);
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
        change(
            option.id === 'default'
                ? {
                      pillars: structuredClone(option.pillars),
                      criteria: { source: 'default', templateId: null, name: 'Default', basedOn: null },
                  }
                : criteriaFromTemplate(option),
        );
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
                <PillarsEditor pillars={pillars} onChange={edit} />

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
