// FRONTEND ONLY: no backend yet (getTemplates / deleteTemplate in practice.api.js use sample data).
// The Template Library side panel on Solo Practice: start a session from a saved setup, open one to see
// its details, edit or delete it, or create a new template.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, PanelRight, Pencil, Plus, Trash2 } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { cn } from '../../../lib/utils';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { deleteTemplate, getTemplates } from '../practice.api';
import { DELIVERY_LABELS, formatDate, formatDuration } from '../practiceText';
import PillButton from './PillButton';
import SidePanel from './SidePanel';

const iconButton = 'grid size-9 place-items-center rounded-lg hover:bg-canvas';

export default function TemplateLibrary({ open, onClose }) {
    return (
        <SidePanel open={open} onClose={onClose} label="Template Library">
            <TemplateList />
        </SidePanel>
    );
}

function TemplateList() {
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
            <header className="flex items-center gap-3 px-6 pt-8 pr-16">
                <PanelRight aria-hidden="true" className="size-6 text-ink" />
                <h2 className="text-2xl leading-tight text-ink">Template Library</h2>
            </header>
            <p className="mt-1 px-6 text-sm text-muted">
                Saved setups you can start again in one click. You can still change them before recording.
            </p>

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
                        <div className="rounded-card border border-dashed border-line bg-white px-6 py-10 text-center">
                            <p className="text-sm font-semibold text-ink">No templates yet</p>
                            <p className="mt-1 text-sm text-muted">
                                Save a setup you use often, then start it from here next time.
                            </p>
                        </div>
                    )}
                    <ul className="space-y-3">
                        {templates?.map((template) => (
                            <TemplateCard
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

/** One template: name and date, Start, edit and delete; opens to show its setup. */
function TemplateCard({ template, expanded, onToggle, onDelete }) {
    const detailsId = `template-details-${template.id}`;
    const details = [
        ['Estimated duration', formatDuration(template.duration_minutes)],
        ['Role', template.role],
        ['Target audience', template.audience],
        ['Criteria', template.criteria],
        ['Delivery', DELIVERY_LABELS[template.delivery]],
    ];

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
                    <span className="block text-base font-semibold text-ink">{template.title}</span>
                    <span className="mt-1 block text-xs text-muted">Created on {formatDate(template.created_at)}</span>
                </span>
                <ChevronDown
                    aria-hidden="true"
                    className={cn('mt-0.5 size-5 shrink-0 text-ink transition-transform', expanded && 'rotate-180')}
                />
            </button>

            {expanded && (
                <dl id={detailsId} className="mt-3 divide-y divide-divider border-t border-divider text-sm">
                    {details.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-4 py-2.5">
                            <dt className="text-muted">{label}</dt>
                            <dd className="text-right font-semibold text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <div className="mt-3 flex items-center justify-between">
                {/* FRONTEND ONLY: the setup isn't built yet; this opens a placeholder page. */}
                <PillButton to={`/practice/new/setup?template=${template.id}`} className="px-7">
                    Start
                </PillButton>
                <div className="flex gap-1">
                    <Link
                        to={`/practice/templates/${template.id}/edit`}
                        aria-label={`Edit ${template.title}`}
                        className={iconButton}
                    >
                        <Pencil aria-hidden="true" className="size-[18px] text-muted" />
                    </Link>
                    <button
                        type="button"
                        aria-label={`Delete ${template.title}`}
                        onClick={onDelete}
                        className={iconButton}
                    >
                        <Trash2 aria-hidden="true" className="size-[18px] text-danger" />
                    </button>
                </div>
            </div>
        </li>
    );
}