// "Join a group" pop-up (docs/api-groups.md section 3): type or paste a code or invite link, see which group it is, then join.

import { useEffect, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import { joinGroup, lookupGroupCode } from '../groups.api';
import GroupLogo from './GroupLogo';
import Modal from './Modal';

// Wait this long after the last key before looking the code up.
const LOOKUP_DELAY_MS = 400;

/** Pulls the code out of what was typed: "k7rm-q4tx", "https://…/join/K7RM-Q4TX" or "…?code=K7RM-Q4TX". */
function codeFrom(text) {
    const value = text.trim();
    if (!value) return '';
    const fromQuery = value.match(/[?&]code=([^&#]+)/i);
    const raw = fromQuery ? fromQuery[1] : value.split(/[/#?]/).filter(Boolean).pop();
    return decodeURIComponent(raw ?? '').toUpperCase();
}

/** `initialCode` fills the field (from an invite link like /groups/join?code=K7RM-Q4TX). */
export default function JoinGroupModal({ open, onClose, initialCode = '' }) {
    return (
        <Modal open={open} onClose={onClose} label="Join a group">
            <JoinForm initialCode={initialCode} onClose={onClose} />
        </Modal>
    );
}

function JoinForm({ initialCode, onClose }) {
    const navigate = useNavigate();
    const [text, setText] = useState(initialCode);
    // { code, status: 'idle' | 'looking' | 'found' | 'missing' | 'failed', group }
    const [lookup, setLookup] = useState({ code: '', status: 'idle', group: null });
    const [joining, setJoining] = useState(false);
    const [joinError, setJoinError] = useState('');
    const [requested, setRequested] = useState(null);

    const code = codeFrom(text);

    // Look the code up once typing pauses.
    useEffect(() => {
        if (!code) return undefined;
        let active = true;
        const timer = setTimeout(() => {
            setLookup({ code, status: 'looking', group: null });
            lookupGroupCode(code)
                .then((group) => active && setLookup({ code, status: 'found', group }))
                .catch((error) => {
                    if (!active) return;
                    const missing = error.response?.status === 404;
                    setLookup({ code, status: missing ? 'missing' : 'failed', group: null });
                });
        }, LOOKUP_DELAY_MS);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [code]);

    // Only trust a lookup made for the code that's in the field now.
    const current = lookup.code === code ? lookup : { status: code ? 'looking' : 'idle', group: null };
    const group = current.status === 'found' ? current.group : null;

    async function join(event) {
        event.preventDefault();
        if (!group) return;
        if (group.is_member) {
            navigate(`/groups/${group.id}`);
            return;
        }
        setJoining(true);
        setJoinError('');
        try {
            const result = await joinGroup(code);
            if (result.status === 'member') navigate(`/groups/${result.group_id}`);
            else setRequested(group);
        } catch {
            setJoinError('Couldn’t join right now. Try again.');
            setJoining(false);
        }
    }

    if (requested) {
        return (
            <div className="py-4 text-center">
                <CircleCheck aria-hidden="true" className="mx-auto size-10 text-success" />
                <h2 className="mt-3 text-lg text-ink">Request sent</h2>
                <p className="mt-1 text-sm text-muted">
                    {requested.primary_host} will review it. {requested.name} shows up in your groups once you’re
                    approved.
                </p>
                <Button size="sm" className="mt-5" onClick={onClose}>
                    Done
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={join} noValidate>
            <h2 className="text-lg text-ink">Join a group</h2>
            <p className="mt-1 text-xs text-muted">Enter the code or paste the invite link you got from the group.</p>

            <label htmlFor="join-code" className="mt-4 block text-xs font-semibold text-ink">
                Group code or link
            </label>
            <input
                id="join-code"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="e.g. K7RM-Q4TX"
                autoComplete="off"
                autoFocus
                aria-invalid={current.status === 'missing' || undefined}
                aria-describedby="join-code-status"
                className="mt-1.5 h-10 w-full rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand"
            />

            <div id="join-code-status" aria-live="polite" className="mt-3">
                {current.status === 'looking' && <p className="text-xs text-muted">Looking up the code…</p>}
                {current.status === 'missing' && (
                    <FieldError>No group has this code. Check it with the person who sent it.</FieldError>
                )}
                {current.status === 'failed' && <FieldError>Couldn’t check the code. Try again.</FieldError>}
                {group && <GroupPreview group={group} />}
            </div>

            {joinError && <FieldError className="mt-3">{joinError}</FieldError>}

            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose}>
                    Cancel
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={!group || (group.has_pending_request && !group.is_member)}
                    loading={joining}
                    loadingText="Sending…"
                >
                    {group?.is_member ? 'Open group' : group?.has_pending_request ? 'Request sent' : 'Ask to join'}
                </Button>
            </div>
        </form>
    );
}

/** The group the code belongs to, and what happens when you join. */
function GroupPreview({ group }) {
    const privacy = group.privacy === 'private' ? 'Private group' : 'Public group';
    const where = group.unit ? `Joins Unit ${group.unit.name} as a Member.` : 'Joins as staff: the host picks Co-Host or Coach.';
    const note = group.is_member
        ? 'You’re already in this group.'
        : group.has_pending_request
          ? 'You already asked. The host will review it.'
          : `${where} The host approves you first.`;

    return (
        <div className="flex items-center gap-3 rounded-xl bg-canvas p-3">
            <GroupLogo src={group.logo_url} className="size-10 rounded-lg" />
            <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{group.name}</p>
                <p className="text-[11px] text-muted">
                    {privacy} · {group.member_count} members · Primary Host {group.primary_host}
                </p>
                <p className="text-[11px] text-[#C25E1F]">{note}</p>
            </div>
        </div>
    );
}