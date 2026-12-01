// FRONTEND ONLY: no backend yet (lookupRehearsalCode and joinRehearsal in rehearsal.api.js answer from sample codes).
// Join rehearsal (/rehearsal/join, or /rehearsal/join?code=KHM-4821 from a link): enter the code, see which
// session it is, accept the recording notice, then go to the mic test.

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import Checkbox from '../../../components/ui/Checkbox';
import { cn } from '../../../lib/utils';
import Pill from '../../groups/components/Pill';
import { formatShortDay, formatTime, formatWeekday } from '../../home/dates';
import { joinRehearsal, lookupRehearsalCode } from '../rehearsal.api';
import { micTestUrl } from '../sessionText';

// Wait this long after the last key before looking the code up.
const LOOKUP_DELAY_MS = 400;

export default function JoinRehearsal() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [text, setText] = useState(searchParams.get('code') ?? '');
    // { code, status: 'found' | 'missing' | 'failed', session }
    const [lookup, setLookup] = useState({ code: '', status: null, session: null });
    const [acknowledged, setAcknowledged] = useState(false);
    const [joining, setJoining] = useState(false);
    const [joinFailed, setJoinFailed] = useState(false);

    const code = text.trim().toUpperCase();

    useEffect(() => {
        if (!code) return undefined;
        let active = true;
        const timer = setTimeout(() => {
            lookupRehearsalCode(code)
                .then((session) => active && setLookup({ code, status: 'found', session }))
                .catch((error) => {
                    if (!active) return;
                    const missing = error.response?.status === 404;
                    setLookup({ code, status: missing ? 'missing' : 'failed', session: null });
                });
        }, LOOKUP_DELAY_MS);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [code]);

    // Only trust a lookup made for the code that's in the field now.
    const current = code && lookup.code === code ? lookup : { status: code ? 'looking' : null, session: null };
    const session = current.session;
    const invalid = current.status === 'missing' || (session && !session.active);
    const canJoin = session?.active && acknowledged && !joining;

    async function join(event) {
        event.preventDefault();
        if (!canJoin) return;
        setJoining(true);
        setJoinFailed(false);
        try {
            const result = await joinRehearsal(code);
            navigate(micTestUrl(result.session_id));
        } catch {
            setJoinFailed(true);
            setJoining(false);
        }
    }

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Join rehearsal · Khameo</title>
            <h1 className="text-[32px] leading-tight text-ink">Join rehearsal</h1>
            <p className="mt-1 text-sm text-muted">Enter your session code and review the recording notice.</p>

            <form
                onSubmit={join}
                noValidate
                className="mx-auto mt-10 max-w-[460px] rounded-card border border-divider bg-white p-8"
            >
                <p className="text-xs font-semibold tracking-wide text-danger uppercase">Participant access</p>
                <h2 className="mt-1 text-2xl text-ink">Join a rehearsal</h2>

                {invalid && (
                    <Alert variant="error" title="Invalid session code" icon={false} className="mt-5">
                        The code you entered is incorrect or the session is no longer active. Please check with your
                        Host and try again.
                    </Alert>
                )}
                {(current.status === 'failed' || joinFailed) && (
                    <Alert variant="error" title="Couldn’t reach the session" icon={false} className="mt-5">
                        Check your connection and try again.
                    </Alert>
                )}

                <label htmlFor="rehearsal-code" className="mt-5 block text-xs font-semibold text-ink">
                    Rehearsal code
                </label>
                <input
                    id="rehearsal-code"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="KHM-0000"
                    autoComplete="off"
                    autoFocus
                    aria-invalid={invalid || undefined}
                    className={cn(
                        'mt-1.5 h-11 w-full rounded-xl border bg-white px-3 text-sm tracking-wide text-ink uppercase outline-none',
                        invalid ? 'border-danger-line' : 'border-field focus:border-brand',
                    )}
                />

                <div aria-live="polite" className="mt-4">
                    {current.status === 'looking' && <p className="text-xs text-muted">Looking up the code…</p>}
                    {session && <SessionPreview session={session} />}
                </div>

                <Checkbox
                    size="soft"
                    checked={acknowledged}
                    onChange={(event) => setAcknowledged(event.target.checked)}
                    className="mt-5"
                >
                    I understand and acknowledge that this rehearsal will be recorded.
                </Checkbox>

                <Button
                    type="submit"
                    size="block"
                    className="mt-5"
                    disabled={!canJoin}
                    loading={joining}
                    loadingText="Joining…"
                >
                    Acknowledge &amp; join
                </Button>
            </form>
        </section>
    );
}

/** "You're joining Storytelling Night · Fri, Oct 30 · 7:00 PM · Open Mic Mondays", greyed out when inactive. */
function SessionPreview({ session }) {
    const when = `${formatWeekday(session.starts_at)}, ${formatShortDay(session.starts_at)} · ${formatTime(session.starts_at)}`;

    return (
        <div
            className={cn(
                'flex items-center justify-between gap-3 rounded-xl p-4',
                session.active ? 'bg-brand-soft' : 'bg-canvas opacity-60',
            )}
        >
            <div className="min-w-0">
                <p className="text-[11px] text-muted">You’re joining</p>
                <p className="text-sm font-semibold text-ink">{session.title}</p>
                <p className="text-[11px] text-muted">
                    {when}
                    {session.group_name && ` · ${session.group_name}`}
                </p>
            </div>
            <Pill tone={session.active ? 'success' : 'neutral'}>{session.active ? 'Lobby open' : 'Inactive'}</Pill>
        </div>
    );
}