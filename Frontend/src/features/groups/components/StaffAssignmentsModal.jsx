// "Staff and Unit assignments" on the Units page (docs/api-units.md section 6):
// every Co-Host and Coach, with a tick for each Unit they look after.

import { useCallback, useState } from 'react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import useLoad from '../../settings/useLoad';
import { getStaffAssignments, saveStaffAssignments } from '../units.api';
import Modal from './Modal';
import { STAFF_ROLE_LABELS } from './unitStatus';

/** Calls `onSaved()` after saving, so the Units list can reload. */
export default function StaffAssignmentsModal({ groupId, open, onClose, onSaved }) {
    return (
        <Modal open={open} onClose={onClose} label="Staff and Unit assignments" className="max-w-[720px]">
            <AssignmentsForm groupId={groupId} onClose={onClose} onSaved={onSaved} />
        </Modal>
    );
}

function AssignmentsForm({ groupId, onClose, onSaved }) {
    const load = useCallback(() => getStaffAssignments(groupId), [groupId]);
    const { data, setData, loading, error, reload } = useLoad(load);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    function toggle(memberId, unitId) {
        setData((current) => ({
            ...current,
            staff: current.staff.map((person) =>
                person.id !== memberId
                    ? person
                    : {
                          ...person,
                          unit_ids: person.unit_ids.includes(unitId)
                              ? person.unit_ids.filter((id) => id !== unitId)
                              : [...person.unit_ids, unitId],
                      },
            ),
        }));
    }

    async function save() {
        setSaving(true);
        setSaveError('');
        try {
            await saveStaffAssignments(
                groupId,
                data.staff.map((person) => ({ member_id: person.id, unit_ids: person.unit_ids })),
            );
            onSaved();
        } catch {
            setSaveError('Couldn’t save the assignments. Try again.');
            setSaving(false);
        }
    }

    return (
        <>
            <h2 className="text-lg text-ink">Staff and Unit assignments</h2>
            <p className="mt-1 text-xs text-muted">Tick the Units each Co-Host and Coach looks after.</p>

            {loading ? (
                <div role="status" aria-label="Loading" className="mt-4 h-40 animate-pulse rounded-xl bg-divider/60" />
            ) : error ? (
                <div className="mt-4 text-center">
                    <p className="text-sm text-ink">Couldn’t load the staff.</p>
                    <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
                        Try again
                    </Button>
                </div>
            ) : data.staff.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                    No Co-Hosts or Coaches yet. Share the primary group link from Members & hosts.
                </p>
            ) : (
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-divider text-left text-xs text-muted">
                                <th className="py-2 pr-3 font-normal">Staff</th>
                                {data.units.map((unit) => (
                                    <th key={unit.id} className="px-2 py-2 text-center font-normal">
                                        {unit.name}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data.staff.map((person) => (
                                <tr key={person.id} className="border-b border-divider last:border-b-0">
                                    <td className="py-2.5 pr-3 text-ink">
                                        {person.name}
                                        <span className="ml-1.5 text-xs text-muted">{STAFF_ROLE_LABELS[person.role]}</span>
                                    </td>
                                    {data.units.map((unit) => (
                                        <td key={unit.id} className="px-2 py-2.5 text-center">
                                            <input
                                                type="checkbox"
                                                aria-label={`${person.name} looks after ${unit.name}`}
                                                checked={person.unit_ids.includes(unit.id)}
                                                onChange={() => toggle(person.id, unit.id)}
                                                className="size-4 accent-brand"
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {saveError && <FieldError className="mt-3">{saveError}</FieldError>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button size="sm" disabled={!data?.staff.length} loading={saving} loadingText="Saving…" onClick={save}>
                    Save assignments
                </Button>
            </div>
        </>
    );
}