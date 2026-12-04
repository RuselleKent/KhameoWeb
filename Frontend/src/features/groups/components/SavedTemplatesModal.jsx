// "Saved templates" on the Activities tab (docs/api-activities.md section 8): start a new activity from a
// template, or delete one. Templates are saved from the wizard's Review step.

import { useCallback, useState } from 'react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import { formatDay } from '../../../lib/formatDate';
import useLoad from '../../settings/useLoad';
import { deleteActivityTemplate, getActivitySetup } from '../activities.api';
import Modal from './Modal';

export default function SavedTemplatesModal({ groupId, open, onClose }) {
    return (
        <Modal open={open} onClose={onClose} label="Saved templates">
            <TemplateList groupId={groupId} onClose={onClose} />
        </Modal>
    );
}

function TemplateList({ groupId, onClose }) {
    const load = useCallback(() => getActivitySetup(groupId), [groupId]);
    const { data, setData, loading, error, reload } = useLoad(load);
    const [deleteError, setDeleteError] = useState('');

    async function remove(template) {
        setDeleteError('');
        try {
            await deleteActivityTemplate(groupId, template.id);
            setData((current) => ({ ...current, templates: current.templates.filter((item) => item.id !== template.id) }));
        } catch {
            setDeleteError('Couldn’t delete the template. Try again.');
        }
    }

    return (
        <>
            <h2 className="text-lg text-ink">Saved templates</h2>
            <p className="mt-1 text-xs text-muted">
                Start a new activity from one. Changing a new activity never changes the template.
            </p>

            {loading ? (
                <div role="status" aria-label="Loading" className="mt-4 h-32 animate-pulse rounded-xl bg-divider/60" />
            ) : error ? (
                <div className="mt-4 text-center">
                    <p className="text-sm text-ink">Couldn’t load the templates.</p>
                    <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
                        Try again
                    </Button>
                </div>
            ) : data.templates.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                    No templates yet. Turn on “Save as template” on the Review step of a new activity.
                </p>
            ) : (
                <ul className="mt-4 flex flex-col divide-y divide-divider">
                    {data.templates.map((template) => (
                        <li key={template.id} className="flex items-center justify-between gap-3 py-3">
                            <span>
                                <span className="block text-sm font-semibold text-ink">{template.title}</span>
                                <span className="block text-xs text-muted">Saved {formatDay(template.created_at)}</span>
                            </span>
                            <span className="flex gap-2">
                                <Button variant="neutral" size="sm" onClick={() => remove(template)}>
                                    Delete
                                </Button>
                                <Button to={`/groups/${groupId}/activities/new?template=${template.id}`} size="sm">
                                    Use
                                </Button>
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            {deleteError && <FieldError className="mt-3">{deleteError}</FieldError>}

            <div className="mt-5 flex justify-end">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Close
                </Button>
            </div>
        </>
    );
}
