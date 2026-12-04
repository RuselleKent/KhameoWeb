// "New Unit" on the Units page (docs/api-units.md section 2). Opens the new Unit's page after saving.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import { getFieldErrors } from '../../../lib/apiErrors';
import { createUnit } from '../units.api';
import Modal from './Modal';

const fieldClass =
    'mt-1.5 w-full rounded-xl border border-field bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand';

export default function NewUnitModal({ groupId, open, onClose }) {
    return (
        <Modal open={open} onClose={onClose} label="New Unit">
            <NewUnitForm groupId={groupId} onClose={onClose} />
        </Modal>
    );
}

function NewUnitForm({ groupId, onClose }) {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    async function save(event) {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            const unit = await createUnit(groupId, { name: name.trim(), description: description.trim() || null });
            navigate(`/groups/${groupId}/units/${unit.id}`);
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: 'Couldn’t create the Unit. Try again.' });
            setSaving(false);
        }
    }

    return (
        <form onSubmit={save} noValidate>
            <h2 className="text-lg text-ink">New Unit</h2>
            <p className="mt-1 text-xs text-muted">A class or team. It gets its own join code for Members.</p>

            <label htmlFor="unit-name" className="mt-4 block text-xs font-semibold text-ink">
                Name
            </label>
            <input
                id="unit-name"
                value={name}
                maxLength={60}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. BSIT 4-A"
                autoFocus
                className={fieldClass}
            />
            {errors.name && <FieldError className="mt-2">{errors.name}</FieldError>}

            <label htmlFor="unit-description" className="mt-4 block text-xs font-semibold text-ink">
                Description <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
                id="unit-description"
                value={description}
                maxLength={500}
                rows={3}
                onChange={(event) => setDescription(event.target.value)}
                className={`${fieldClass} resize-none`}
            />
            {errors.description && <FieldError className="mt-2">{errors.description}</FieldError>}
            {errors.form && <FieldError className="mt-2">{errors.form}</FieldError>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={!name.trim()} loading={saving} loadingText="Creating…">
                    Create Unit
                </Button>
            </div>
        </form>
    );
}