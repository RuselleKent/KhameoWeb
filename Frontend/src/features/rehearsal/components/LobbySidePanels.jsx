// FRONTEND ONLY: no backend yet. Right column of the lobby: invite members, lobby settings, and the
// people waiting to be let in. Every change goes through the page, which calls rehearsal.api.js.

import { useState } from 'react';
import Button from '../../../components/ui/Button';
import FieldError from '../../../components/ui/FieldError';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import Toggle from '../../groups/components/Toggle';
import { formatTime } from '../../home/dates';
import Avatar from './Avatar';
import useCopy from '../useCopy';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The access code, copy link / new code, and invite by email. `onInvite(email)` resolves when sent. */
export function InvitePanel({ lobby, inviteLink, busy, onNewCode, onInvite }) {
    const [copied, copy] = useCopy();
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');

    async function invite(event) {
        event.preventDefault();
        const value = email.trim();
        if (!EMAIL_PATTERN.test(value)) {
            setError('Enter an email address like name@school.edu.ph.');
            return;
        }
        setError('');
        try {
            await onInvite(value);
            setEmail('');
        } catch {
            setError('Couldn’t send the invite. Try again.');
        }
    }

    return (
        <Panel title="Invite members">
            <div id="invite" className="scroll-mt-6">
                <p className="mt-3 text-[11px] text-muted">Access code</p>
                <p className="font-display text-[32px] leading-tight tracking-wide text-ink">{lobby.lobby_code}</p>
                <div className="mt-2 flex gap-2">
                    <Button variant="neutral" size="sm" onClick={() => copy(inviteLink)}>
                        {copied ? 'Copied' : 'Copy link'}
                    </Button>
                    <Button variant="neutral" size="sm" disabled={busy} onClick={onNewCode}>
                        New code
                    </Button>
                </div>

                <form onSubmit={invite} noValidate className="mt-4">
                    <label htmlFor="invite-email" className="text-[11px] text-muted">
                        Invite by email
                    </label>
                    <div className="mt-1 flex gap-2">
                        <input
                            id="invite-email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="name@school.edu.ph"
                            aria-invalid={error ? true : undefined}
                            className={cn(
                                'h-9 min-w-0 flex-1 rounded-xl border bg-white px-3 text-xs text-ink outline-none',
                                error ? 'border-danger-line' : 'border-field focus:border-brand',
                            )}
                        />
                        <Button type="submit" size="sm" disabled={busy}>
                            Invite
                        </Button>
                    </div>
                    {error && <FieldError className="mt-2">{error}</FieldError>}
                </form>
            </div>
        </Panel>
    );
}

const SETTINGS = [
    { key: 'listeners_allowed', label: 'Unassigned members can join as listeners' },
    { key: 'listeners_see_transcript', label: 'Listeners can see the live transcript' },
    { key: 'members_swap_parts', label: 'Members can swap parts' },
];

/** Three on/off settings. `onChange({ key: value })` saves one. */
export function LobbySettings({ settings, onChange }) {
    return (
        <Panel title="Lobby settings">
            <ul className="mt-3 space-y-3">
                {SETTINGS.map((setting) => (
                    <li key={setting.key} className="flex items-center justify-between gap-4">
                        <span className="text-xs text-ink">{setting.label}</span>
                        <Toggle
                            checked={settings[setting.key]}
                            label={setting.label}
                            onChange={(value) => onChange({ [setting.key]: value })}
                        />
                    </li>
                ))}
            </ul>
            <p className="mt-3 text-[11px] text-muted">
                You can assign listeners to a section later, even during a break.
            </p>
        </Panel>
    );
}

/** People asking to get in. Hidden when nobody is waiting. */
export function WaitingRoom({ waiting, busy, onAdmit, onDecline }) {
    if (waiting.length === 0) return null;

    return (
        <section className="rounded-card border-2 border-accent bg-white p-5">
            <div className="flex items-center justify-between">
                <h2 className="text-base text-ink">Waiting to join</h2>
                <Pill tone="warning">{waiting.length} waiting</Pill>
            </div>
            <ul className="mt-3 space-y-2">
                {waiting.map((guest) => (
                    <li key={guest.id} className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2">
                        <Avatar person={{ name: guest.name ?? guest.email, avatar_url: null }} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-ink">{guest.name ?? guest.email}</p>
                            {guest.on_invite_list ? (
                                <p className="text-[11px] text-muted">
                                    Invited by {guest.via} · {formatTime(guest.asked_at)}
                                </p>
                            ) : (
                                <p className="text-[11px] text-danger">
                                    Not on your invite list · joined with the code
                                </p>
                            )}
                        </div>
                        <Button
                            variant="neutral"
                            size="sm"
                            className="h-8"
                            disabled={busy}
                            onClick={() => onDecline(guest)}
                        >
                            Decline
                        </Button>
                        <Button
                            variant={guest.on_invite_list ? 'primary' : 'neutral'}
                            size="sm"
                            className="h-8"
                            disabled={busy}
                            onClick={() => onAdmit(guest)}
                        >
                            Admit
                        </Button>
                    </li>
                ))}
            </ul>
            <p className="mt-3 text-[11px] text-muted">
                Only admit people you expect. Admitted guests join as listeners.
            </p>
        </section>
    );
}