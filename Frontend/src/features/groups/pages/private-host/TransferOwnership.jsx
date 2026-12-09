// The two pop-ups behind "Choose a new owner": first type the group name to confirm, then pick the new
// Primary Host and your role afterwards, and send the request (requestTransfer in settings.api.js).
// Only verified Hosts already in the group can be picked; they accept from the group's banner.

import { useState } from 'react';
import Button from '../../../../components/ui/Button';
import FieldError from '../../../../components/ui/FieldError';
import Modal from '../../components/Modal';
import { requestTransfer } from '../../settings.api';

const MY_ROLES = [
    { id: 'co_host', label: 'Co-Host' },
    { id: 'coach', label: 'Coach' },
    { id: 'member', label: 'Member' },
    { id: 'leave', label: 'Leave the group' },
];

const fieldClass =
    'mt-1.5 h-10 w-full rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand';

/** `onSent(danger)` gets the updated danger zone once the request is sent. */
export default function TransferOwnership({ open, groupId, danger, onClose, onSent }) {
    return (
        <Modal open={open} onClose={onClose} label="Transfer ownership" className="max-w-[420px]">
            {/* Mounted only while open, so it starts again at step 1 every time. */}
            <TransferSteps groupId={groupId} danger={danger} onClose={onClose} onSent={onSent} />
        </Modal>
    );
}

function TransferSteps({ groupId, danger, onClose, onSent }) {
    const [step, setStep] = useState('confirm');
    const [typedName, setTypedName] = useState('');
    const [hostId, setHostId] = useState(danger.candidates[0]?.id ?? '');
    const [myRole, setMyRole] = useState('co_host');
    const [sending, setSending] = useState(false);
    const [failed, setFailed] = useState(false);

    const nameMatches = typedName.trim() === danger.group_name;
    const host = danger.candidates.find((candidate) => candidate.id === hostId);

    async function send() {
        setSending(true);
        setFailed(false);
        try {
            onSent(await requestTransfer(groupId, { hostId, myRole, confirmName: typedName.trim() }));
        } catch {
            setFailed(true);
            setSending(false);
        }
    }

    if (step === 'confirm') {
        return (
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    if (nameMatches) setStep('choose');
                }}
            >
                <h2 className="pr-8 text-lg text-ink">Transfer ownership?</h2>
                <p className="mt-2 text-sm text-muted">
                    You stop being the Primary Host and can’t undo this yourself. The new Primary Host must accept.
                </p>
                <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-xs text-[#B84A0F]">
                    Type the group name to confirm.
                </p>
                <label className="mt-3 block text-xs font-semibold text-ink">
                    Group name
                    <input
                        autoFocus
                        value={typedName}
                        onChange={(event) => setTypedName(event.target.value)}
                        placeholder={danger.group_name}
                        autoComplete="off"
                        className={fieldClass}
                    />
                </label>
                <div className="mt-5 flex justify-end gap-2">
                    <Button variant="neutral" size="sm" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="danger" size="sm" disabled={!nameMatches}>
                        Transfer ownership
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div>
            <h2 className="pr-8 text-lg text-ink">Transfer ownership?</h2>
            <p className="mt-2 text-sm text-muted">
                {host ? `${host.name} must accept.` : 'They must accept.'} Until then, you stay the Primary Host.
            </p>

            <label className="mt-4 block text-xs font-semibold text-ink">
                New Primary Host
                <select value={hostId} onChange={(event) => setHostId(Number(event.target.value))} className={fieldClass}>
                    {danger.candidates.map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                            {candidate.name} · {candidate.role}
                        </option>
                    ))}
                </select>
            </label>
            <label className="mt-3 block text-xs font-semibold text-ink">
                Your role after transfer
                <select value={myRole} onChange={(event) => setMyRole(event.target.value)} className={fieldClass}>
                    {MY_ROLES.map((role) => (
                        <option key={role.id} value={role.id}>
                            {role.label}
                        </option>
                    ))}
                </select>
            </label>

            {danger.candidates.length === 0 && (
                <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-xs text-[#B84A0F]">
                    Nobody here can take over yet. Only verified Hosts who are already in the group can become Primary
                    Host.
                </p>
            )}
            {failed && <FieldError className="mt-3">Couldn’t send the request. Try again.</FieldError>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button
                    variant="accent"
                    size="sm"
                    disabled={!host}
                    loading={sending}
                    loadingText="Sending…"
                    onClick={send}
                >
                    Send request
                </Button>
            </div>
        </div>
    );
}