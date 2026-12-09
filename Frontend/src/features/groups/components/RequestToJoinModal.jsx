// "Ask to join" pop-up for a public group found on Explore (docs/api-groups.md section 9):
// see the group and how approval works, add an optional note for the Primary Host, then send.

import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import { requestToJoin } from '../groups.api';
import GroupLogo from './GroupLogo';
import Modal from './Modal';

const MAX_MESSAGE = 300;

/** `group` is the Explore card's group (null keeps it closed). `onSent(group)` marks its card as Requested. */
export default function RequestToJoinModal({ group, onClose, onSent }) {
    return (
        <Modal open={Boolean(group)} onClose={onClose} label="Ask to join">
            {group && <RequestForm key={group.id} group={group} onClose={onClose} onSent={onSent} />}
        </Modal>
    );
}

function RequestForm({ group, onClose, onSent }) {
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const [sent, setSent] = useState(false);

    async function send(event) {
        event.preventDefault();
        setSending(true);
        setError('');
        try {
            await requestToJoin(group.id, message.trim());
            setSent(true);
            onSent(group);
        } catch (err) {
            const fieldError = err.response?.data?.errors?.message?.[0];
            setError(fieldError ?? 'Couldn’t send your request. Try again.');
        } finally {
            setSending(false);
        }
    }

    if (sent) {
        return (
            <div className="py-4 text-center">
                <CircleCheck aria-hidden="true" className="mx-auto size-10 text-success" />
                <h2 className="mt-3 text-lg text-ink">Request sent</h2>
                <p className="mt-1 text-sm text-muted">
                    {group.primary_host} will review it. {group.name} shows up in My groups once you’re approved.
                </p>
                <Button size="sm" className="mt-5" onClick={onClose}>
                    Done
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={send} noValidate>
            <h2 className="text-lg text-ink">Ask to join</h2>
            <p className="mt-1 text-xs text-muted">Public groups let their Primary Host approve every new member.</p>

            <div className="mt-4 flex items-center gap-3 rounded-xl bg-canvas p-3">
                <GroupLogo src={group.logo_url} className="size-10 rounded-lg" />
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{group.name}</p>
                    <p className="text-[11px] text-muted">
                        Public group · {group.member_count} members · Primary Host {group.primary_host}
                    </p>
                </div>
            </div>

            <ol className="mt-4 space-y-1.5 text-xs text-muted">
                <li>
                    <span className="font-semibold text-ink">1.</span> Send your request, with a short note if you like.
                </li>
                <li>
                    <span className="font-semibold text-ink">2.</span> {group.primary_host} approves or declines it.
                </li>
                <li>
                    <span className="font-semibold text-ink">3.</span> Once approved, the group shows up in My groups as a
                    Member.
                </li>
            </ol>

            <label htmlFor="join-message" className="mt-4 block text-xs font-semibold text-ink">
                Note to the host <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
                id="join-message"
                value={message}
                onChange={(event) => setMessage(event.target.value.slice(0, MAX_MESSAGE))}
                rows={3}
                placeholder="Why you'd like to join, or what you want to practice."
                aria-describedby="join-message-count"
                className="mt-1.5 w-full resize-none rounded-xl border border-field bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand"
            />
            <p id="join-message-count" className="mt-1 text-right text-[11px] text-muted tabular-nums">
                {message.length}/{MAX_MESSAGE}
            </p>

            {error && <FieldError className="mt-2">{error}</FieldError>}

            <div className="mt-4 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onClose} disabled={sending}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" loading={sending} loadingText="Sending…">
                    Send request
                </Button>
            </div>
        </form>
    );
}
