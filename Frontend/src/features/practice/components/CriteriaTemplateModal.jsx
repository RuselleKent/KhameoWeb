// FRONTEND ONLY: no backend yet (saveCriteriaTemplate / updateCriteriaTemplate in setup.api.js use sample data).
// The Template Library's "New criteria template" and "Edit" pop-up: a name and the four pillar weights.
// It saves to the same list the setup's Criteria step shows, so both stay in sync.

import { useState } from 'react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import Modal from '../../groups/components/Modal';
import { saveCriteriaTemplate, updateCriteriaTemplate } from '../setup/setup.api';
import PillarsEditor from '../setup/components/CriteriaEditor';
import { criteriaProblem, SOLO_DEFAULT_PILLARS } from '../setup/setupDraft';

/**
 * `template` is the one to edit, or null for a new one (which starts from the default weights).
 *
 * <CriteriaTemplateModal open={open} template={editing} onClose={close} onSaved={(template) => …} />
 */
export default function CriteriaTemplateModal({ open, template, onClose, onSaved }) {
    const label = template ? 'Edit criteria template' : 'New criteria template';
    return (
        <Modal open={open} onClose={onClose} label={label} className="max-h-[90dvh] max-w-[640px] overflow-y-auto">
            {/* Modal mounts this only while open, so the form starts from the template each time. */}
            <CriteriaTemplateForm template={template} title={label} onCancel={onClose} onSaved={onSaved} />
        </Modal>
    );
}

function CriteriaTemplateForm({ template, title, onCancel, onSaved }) {
    const [name, setName] = useState(template?.name ?? '');
    const [pillars, setPillars] = useState(() => structuredClone(template?.pillars ?? SOLO_DEFAULT_PILLARS));
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    const problem = criteriaProblem(pillars);

    async function submit(event) {
        event.preventDefault();
        if (!name.trim() || problem) return;
        setSaving(true);
        setErrors({});
        try {
            const body = { name: name.trim(), pillars };
            onSaved(await (template ? updateCriteriaTemplate(template.id, body) : saveCriteriaTemplate(body)));
        } catch (failure) {
            const response = failure.response;
            if (response?.status === 404) {
                setErrors({ form: 'This template was deleted. Close this window to see your current templates.' });
            } else {
                const fields = response?.data?.errors ?? {};
                setErrors({
                    name: fields.name?.[0],
                    form: fields.name
                        ? fields.pillars?.[0]
                        : (fields.pillars?.[0] ?? 'Couldn’t save the template. Try again.'),
                });
            }
            setSaving(false);
        }
    }

    return (
        <form onSubmit={submit}>
            <h2 className="pr-8 text-lg text-ink">{title}</h2>
            <p className="mt-1 text-sm text-muted">
                Choose how AI weighs the four pillars. You can pick this template on the Criteria step of any new
                session.
            </p>

            <label className="mt-4 block text-xs font-semibold text-ink">
                Template name
                <input
                    autoFocus
                    value={name}
                    maxLength={40}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Thesis defense focus"
                    aria-invalid={Boolean(errors.name) || undefined}
                    className="mt-1.5 h-10 w-full rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand"
                />
            </label>
            {errors.name && <FieldError className="mt-2">{errors.name}</FieldError>}

            <PillarsEditor pillars={pillars} onChange={setPillars} />

            {errors.form && <FieldError className="mt-4">{errors.form}</FieldError>}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                {problem && <p className="mr-auto text-xs font-semibold text-danger">{problem}</p>}
                <Button variant="neutral" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={!name.trim() || Boolean(problem)}
                    loading={saving}
                    loadingText="Saving…"
                >
                    {template ? 'Save changes' : 'Save template'}
                </Button>
            </div>
        </form>
    );
}
