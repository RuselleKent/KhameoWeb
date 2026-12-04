// "Change staff" on a Unit's page (docs/api-units.md section 5): tick the Co-Hosts and Coaches for this Unit.

import { useCallback, useState } from 'react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import useLoad from '../../settings/useLoad';
import { getStaffAssignments, setUnitStaff } from '../units.api';
import Modal from './Modal';
import { STAFF_ROLE_LABELS } from './unitStatus';

/** `unit`: the UnitDetail. Calls `onSaved(updatedUnit)` after saving. */
export default function ChangeUnitStaffModal({ groupId, unit, open, onClose, onSaved }) {
    return (
        <Modal open={open} onClose={onClose} label="Change staff">
            <StaffForm groupId={groupId} unit={unit} onClose={onClose} onSaved={onSaved} />
        </Modal>
    );
}

function StaffForm({ groupId, unit, onClose, onSaved }) {
    const load = useCallback(() => getStaffAssignments(groupId), [groupId]);
    const { data, loading, error, reload } = useLoad(load);
    const [selected, setSelected] = useState(() => unit.staff.map((person) => person.id));
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    function toggle(id) {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    }

    async function save() {
        setSaving(true);
        setSaveError('');
        try {
            onSaved(await setUnitStaff(groupId, unit.id, selected));
        } catch {
            setSaveError('Couldn’t save the staff. Try again.');
            setSaving(false);
        }
    }

    return (
        <>
            <h2 className="text-lg text-ink">Staff for {unit.name}</h2>
            <p className="mt-1 text-xs text-muted">Co-Hosts and Coaches who look after this Unit.</p>

            {loading ? (
                <div role="status" aria-label="Loading" className="mt-4 h-32 animate-pulse rounded-xl bg-divider/60" />
            ) : error ? (
                <div className="mt-4 text-center">
                    <p className="text-sm text-ink">Couldn’t load the staff.</p>
                    <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
                        Try again
                    </Button>
                </div>
            ) : data.staff.length === 0 ? (
                <p className="mt-4 text-sm text-muted">No Co-Hosts or Coaches yet. Share the primary group link first.</p>
            ) : (
                <ul className="mt-4 flex flex-col gap-2">
                    {data.staff.map((person) => (
                        <li key={person.id}>
                            <label className="flex items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={selected.includes(person.id)}
                                    onChange={() => toggle(person.id)}
                                    className="size-4 accent-brand"
                                />
                                {person.name}
                                <span className="text-xs text-muted">{STAFF_ROLE_LABELS[person.role]}</span>
                            </label>
                        </li>
                    ))}
                </ul>
            )}

            {saveError && <FieldError className="mt-3">{saveError}</FieldError>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button size="sm" disabled={!data} loading={saving} loadingText="Saving…" onClick={save}>
                    Save staff
                </Button>
            </div>
        </>
    );
}