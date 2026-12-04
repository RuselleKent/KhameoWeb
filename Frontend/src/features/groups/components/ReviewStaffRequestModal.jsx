// "Review" on Members & hosts: approve someone who asked to join with the group's own link.
// The Primary Host picks Co-Host or Coach and at least one Unit (docs/api-groups.md section 5).

import { useState } from 'react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import { getFieldErrors } from '../../../lib/apiErrors';
import { cn } from '../../../lib/utils';
import { approveJoinRequest } from '../members.api';
import Modal from './Modal';

const ROLES = [
    { id: 'co_host', label: 'Co-Host', note: 'Helps run the group and its Units.' },
    { id: 'coach', label: 'Coach', note: 'Reviews and grades submissions in their Units.' },
];

/** `request` is a JoinRequest; `units` are the group's Units. Calls `onApproved(request)` after saving. */
export default function ReviewStaffRequestModal({ groupId, request, units, onClose, onApproved }) {
    return (
        <Modal open={Boolean(request)} onClose={onClose} label="Review request">
            {request && (
                <ReviewForm groupId={groupId} request={request} units={units} onClose={onClose} onApproved={onApproved} />
            )}
        </Modal>
    );
}

function ReviewForm({ groupId, request, units, onClose, onApproved }) {
    const [role, setRole] = useState('');
    const [unitIds, setUnitIds] = useState([]);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    function toggleUnit(id) {
        setUnitIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    }

    async function approve(event) {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            await approveJoinRequest(groupId, request.id, { role, unit_ids: unitIds });
            onApproved(request);
        } catch (error) {
            const fieldErrors = getFieldErrors(error);
            setErrors(
                Object.keys(fieldErrors).length
                    ? fieldErrors
                    : { form: error.response?.status === 409 ? 'Someone already handled this request.' : 'Couldn’t approve right now. Try again.' },
            );
            setSaving(false);
        }
    }

    return (
        <form onSubmit={approve} noValidate>
            <h2 className="text-lg text-ink">Add {request.name} to the staff</h2>
            <p className="mt-1 text-xs text-muted">{request.email}</p>

            <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-ink">Role</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                    {ROLES.map((option) => (
                        <label
                            key={option.id}
                            className={cn(
                                'cursor-pointer rounded-xl border p-3',
                                role === option.id ? 'border-brand bg-brand-soft/40' : 'border-divider',
                            )}
                        >
                            <input
                                type="radio"
                                name="role"
                                value={option.id}
                                checked={role === option.id}
                                onChange={() => setRole(option.id)}
                                className="sr-only"
                            />
                            <span className="block text-sm font-semibold text-ink">{option.label}</span>
                            <span className="block text-xs text-muted">{option.note}</span>
                        </label>
                    ))}
                </div>
                {errors.role && <FieldError className="mt-2">{errors.role}</FieldError>}
            </fieldset>

            <fieldset className="mt-4">
                <legend className="text-xs font-semibold text-ink">Units they look after</legend>
                {units.length > 0 ? (
                    <ul className="mt-2 flex flex-col gap-1.5">
                        {units.map((unit) => (
                            <li key={unit.id}>
                                <label className="flex items-center gap-2 text-sm text-ink">
                                    <input
                                        type="checkbox"
                                        checked={unitIds.includes(unit.id)}
                                        onChange={() => toggleUnit(unit.id)}
                                        className="size-4 accent-brand"
                                    />
                                    {unit.name}
                                </label>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-xs text-muted">Create a Unit first, then approve staff into it.</p>
                )}
                {errors.unit_ids && <FieldError className="mt-2">{errors.unit_ids}</FieldError>}
            </fieldset>

            {errors.form && <FieldError className="mt-3">{errors.form}</FieldError>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" loading={saving} loadingText="Approving…">
                    Approve
                </Button>
            </div>
        </form>
    );
}