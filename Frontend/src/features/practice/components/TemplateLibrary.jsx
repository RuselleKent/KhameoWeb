// FRONTEND ONLY: no backend yet (practice.api.js and setup/setup.api.js use sample data).
// The Template Library side panel on Solo Practice, with two tabs:
// - Practice Templates: saved setups. Start a session from one, open it to see its details, edit or delete it.
// - Criteria Templates: saved evaluation criteria (pillar weights). Use one to start a session with it already
//   picked, or create, edit and delete them. It's the same list as the setup's Criteria step.
// /practice/templates opens the first tab, /practice/templates?tab=criteria the second.

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, PanelRight, Pencil, Plus, Trash2 } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { cn } from '../../../lib/utils';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { deleteTemplate, getTemplates } from '../practice.api';
import { DELIVERY_LABELS, formatDate, formatDuration } from '../practiceText';
import { WeightBar } from '../setup/components/CriteriaEditor';
import { deleteCriteriaTemplate, getCriteriaTemplates } from '../setup/setup.api';
import CriteriaTemplateModal from './CriteriaTemplateModal';
import PillButton from './PillButton';
import SidePanel from './SidePanel';

const iconButton = 'grid size-9 place-items-center rounded-lg hover:bg-canvas';

const TABS = [
    { id: 'practice', label: 'Practice Templates' },
    { id: 'criteria', label: 'Criteria Templates' },
];

export default function TemplateLibrary({ open, onClose }) {
    return (
        <SidePanel open={open} onClose={onClose} label="Template Library">
            <Library />
        </SidePanel>
    );
}

function Library() {
    const [searchParams, setSearchParams] = useSearchParams();
    const tab = searchParams.get('tab') === 'criteria' ? 'criteria' : 'practice';

    function selectTab(id) {
        setSearchParams(id === 'criteria' ? { tab: 'criteria' } : {}, { replace: true });
    }

    return (
        <>
            <header className="flex items-center gap-3 px-6 pt-8 pr-16">
                <PanelRight aria-hidden="true" className="size-6 text-ink" />
                <h2 className="text-2xl leading-tight text-ink">Template Library</h2>
            </header>
            <p className="mt-1 px-6 text-sm text-muted">
                {tab === 'practice'
                    ? 'Saved setups you can start again in one click. You can still change them before recording.'
                    : 'Saved evaluation criteria. Pick one on the Criteria step of any new session, or use it from here.'}
            </p>

            <div className="mt-4 px-6">
                <div
                    role="tablist"
                    aria-label="Template type"
                    className="flex h-11 items-center gap-1 rounded-xl border border-divider bg-white p-1"
                >
                    {TABS.map((item) => {
                        const selected = tab === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                role="tab"
                                id={`templates-tab-${item.id}`}
                                aria-selected={selected}
                                aria-controls={`templates-panel-${item.id}`}
                                onClick={() => selectTab(item.id)}
                                className={cn(
                                    'h-full flex-1 rounded-lg px-3 text-sm transition-colors',
                                    selected ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:text-ink',
                                )}
                            >
                                {item.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div
                role="tabpanel"
                id={`templates-panel-${tab}`}
                aria-labelledby={`templates-tab-${tab}`}
                className="flex min-h-0 flex-1 flex-col"
            >
                {tab === 'practice' ? <PracticeTemplates /> : <CriteriaTemplates />}
            </div>
        </>
    );
}

// ---- Practice Templates --------------------------------------------------------

function PracticeTemplates() {
    const { data: templates, setData, loading, error, reload } = useLoad(getTemplates);
    const [openId, setOpenId] = useState(null);
    const [deleting, setDeleting] = useState(null); // the template waiting for "Delete template?"
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function confirmDelete() {
        setBusy(true);
        setFailed(false);
        try {
            await deleteTemplate(deleting.id);
            setData((list) => list.filter((template) => template.id !== deleting.id));
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
            setDeleting(null);
        }
    }

    return (
        <>
            <div className="mt-4 px-6">
                {/* FRONTEND ONLY: the template setup isn't built yet; this opens a placeholder page. */}
                <Button to="/practice/templates/new" size="sm">
                    <Plus aria-hidden="true" className="size-4" />
                    New template
                </Button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto px-6 pb-8">
                {failed && (
                    <Alert variant="error" className="mb-3">
                        Couldn’t delete that template. Try again.
                    </Alert>
                )}
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {templates?.length === 0 && (
                        <EmptyState title="No templates yet">
                            Save a setup you use often, then start it from here next time.
                        </EmptyState>
                    )}
                    <ul className="space-y-3">
                        {templates?.map((template) => (
                            <PracticeTemplateCard
                                key={template.id}
                                template={template}
                                expanded={openId === template.id}
                                onToggle={() => setOpenId((id) => (id === template.id ? null : template.id))}
                                onDelete={() => setDeleting(template)}
                            />
                        ))}
                    </ul>
                </LoadState>
            </div>

            <ConfirmDialog
                open={Boolean(deleting)}
                title="Delete this template?"
                confirmLabel="Delete template"
                loading={busy}
                loadingText="Deleting…"
                onConfirm={confirmDelete}
                onCancel={() => setDeleting(null)}
            >
                “{deleting?.title}” will be removed from your library. Sessions you already recorded with it stay in
                your history.
            </ConfirmDialog>
        </>
    );
}

/** One practice template: name and date, Start, edit and delete; opens to show its setup. */
function PracticeTemplateCard({ template, expanded, onToggle, onDelete }) {
    const details = [
        ['Estimated duration', formatDuration(template.duration_minutes)],
        ['Role', template.role],
        ['Target audience', template.audience],
        ['Criteria', template.criteria.name],
        ['Delivery', DELIVERY_LABELS[template.delivery]],
    ];

    return (
        <TemplateCard
            id={template.id}
            title={template.title}
            createdAt={template.created_at}
            expanded={expanded}
            onToggle={onToggle}
            details={
                <dl className="divide-y divide-divider">
                    {details.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-4 py-2.5">
                            <dt className="text-muted">{label}</dt>
                            <dd className="text-right font-semibold text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
            }
            primary={
                <PillButton
                    to={`/practice/new/setup?template=${template.id}`}
                    tone="primary"
                    size="md"
                    className="px-7"
                >
                    Start
                </PillButton>
            }
            editAction={
                // FRONTEND ONLY: the template editor isn't built yet; this opens a placeholder page.
                <Link
                    to={`/practice/templates/${template.id}/edit`}
                    aria-label={`Edit ${template.title}`}
                    className={iconButton}
                >
                    <Pencil aria-hidden="true" className="size-[18px] text-muted" />
                </Link>
            }
            onDelete={onDelete}
        />
    );
}

// ---- Criteria Templates --------------------------------------------------------

function CriteriaTemplates() {
    const { data: templates, setData, loading, error, reload } = useLoad(getCriteriaTemplates);
    const [openId, setOpenId] = useState(null);
    // The pop-up: { template: null } for a new one, { template } to edit one, null when closed.
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function confirmDelete() {
        setBusy(true);
        setFailed(false);
        try {
            await deleteCriteriaTemplate(deleting.id);
            setData((list) => list.filter((template) => template.id !== deleting.id));
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
            setDeleting(null);
        }
    }

    function saved(template) {
        setData((list) =>
            list.some((item) => item.id === template.id)
                ? list.map((item) => (item.id === template.id ? template : item))
                : [template, ...list],
        );
        setEditing(null);
    }

    return (
        <>
            <div className="mt-4 px-6">
                <Button size="sm" onClick={() => setEditing({ template: null })}>
                    <Plus aria-hidden="true" className="size-4" />
                    New criteria template
                </Button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto px-6 pb-8">
                {failed && (
                    <Alert variant="error" className="mb-3">
                        Couldn’t delete that template. Try again.
                    </Alert>
                )}
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {templates?.length === 0 && (
                        <EmptyState title="No criteria templates yet">
                            Save the pillar weights you use often, then pick them on the Criteria step of a new session.
                        </EmptyState>
                    )}
                    <ul className="space-y-3">
                        {templates?.map((template) => (
                            <TemplateCard
                                key={template.id}
                                id={template.id}
                                title={template.name}
                                createdAt={template.created_at}
                                expanded={openId === template.id}
                                onToggle={() => setOpenId((id) => (id === template.id ? null : template.id))}
                                summary={
                                    <WeightBar pillars={template.pillars} compact className="mt-3 h-5 text-[10px]" />
                                }
                                details={<PillarList pillars={template.pillars} />}
                                primary={
                                    <PillButton
                                        to={`/practice/new/setup?criteria=${template.id}`}
                                        tone="primary"
                                        size="md"
                                        className="px-7"
                                    >
                                        Use
                                    </PillButton>
                                }
                                editAction={
                                    <button
                                        type="button"
                                        aria-label={`Edit ${template.name}`}
                                        onClick={() => setEditing({ template })}
                                        className={iconButton}
                                    >
                                        <Pencil aria-hidden="true" className="size-[18px] text-muted" />
                                    </button>
                                }
                                onDelete={() => setDeleting(template)}
                            />
                        ))}
                    </ul>
                </LoadState>
            </div>

            <CriteriaTemplateModal
                open={Boolean(editing)}
                template={editing?.template ?? null}
                onClose={() => setEditing(null)}
                onSaved={saved}
            />

            <ConfirmDialog
                open={Boolean(deleting)}
                title="Delete this criteria template?"
                confirmLabel="Delete template"
                loading={busy}
                loadingText="Deleting…"
                onConfirm={confirmDelete}
                onCancel={() => setDeleting(null)}
            >
                “{deleting?.name}” will be removed from your criteria templates. Sessions that used it keep their
                scores, and practice templates that used it go back to the Default criteria.
            </ConfirmDialog>
        </>
    );
}

/** The four pillars of a criteria template: weight and how many factors are scored. */
function PillarList({ pillars }) {
    return (
        <dl className="divide-y divide-divider">
            {pillars.map((pillar) => {
                const scored = pillar.factors.filter((factor) => factor.on).length;
                return (
                    <div key={pillar.id} className="flex justify-between gap-4 py-2.5">
                        <dt className="text-muted">
                            {pillar.name}
                            <span className="ml-1.5 text-xs">
                                · {scored} of {pillar.factors.length} factors
                            </span>
                        </dt>
                        <dd className="text-right font-semibold text-ink">{pillar.weight}%</dd>
                    </div>
                );
            })}
        </dl>
    );
}

// ---- Shared pieces -------------------------------------------------------------

/** A template card: name and date, an optional summary, details when opened, and the actions row. */
function TemplateCard({ id, title, createdAt, expanded, onToggle, summary, details, primary, editAction, onDelete }) {
    const detailsId = `template-details-${id}`;

    return (
        <li className="rounded-card border border-divider bg-white px-5 py-4">
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={expanded}
                aria-controls={detailsId}
                className="flex w-full items-start justify-between gap-3 text-left"
            >
                <span>
                    <span className="block text-base font-semibold text-ink">{title}</span>
                    <span className="mt-1 block text-xs text-muted">Created on {formatDate(createdAt)}</span>
                </span>
                <ChevronDown
                    aria-hidden="true"
                    className={cn('mt-0.5 size-5 shrink-0 text-ink transition-transform', expanded && 'rotate-180')}
                />
            </button>

            {summary}

            {expanded && (
                <div id={detailsId} className="mt-3 border-t border-divider text-sm">
                    {details}
                </div>
            )}

            <div className="mt-3 flex items-center justify-between">
                {primary}
                <div className="flex gap-1">
                    {editAction}
                    <button type="button" aria-label={`Delete ${title}`} onClick={onDelete} className={iconButton}>
                        <Trash2 aria-hidden="true" className="size-[18px] text-danger" />
                    </button>
                </div>
            </div>
        </li>
    );
}

function EmptyState({ title, children }) {
    return (
        <div className="rounded-card border border-dashed border-line bg-white px-6 py-10 text-center">
            <p className="text-sm font-semibold text-ink">{title}</p>
            <p className="mt-1 text-sm text-muted">{children}</p>
        </div>
    );
}
