// FRONTEND ONLY: no backend yet. Right column of Live Rehearsal: join with a code, past sessions,
// and how a rehearsal works.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import { formatShortDay } from '../../home/dates';

/** Code box that opens the Join rehearsal page with the code filled in. */
export function JoinCodeCard() {
    const navigate = useNavigate();
    const [code, setCode] = useState('');

    function join(event) {
        event.preventDefault();
        const value = code.trim().toUpperCase();
        navigate(value ? `/rehearsal/join?code=${encodeURIComponent(value)}` : '/rehearsal/join');
    }

    return (
        <Panel title="Join with code">
            <form onSubmit={join} className="mt-3 space-y-2">
                <input
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="KHM-0000"
                    aria-label="Rehearsal code"
                    className="h-10 w-full rounded-xl border border-field bg-white px-3 text-center text-sm tracking-wide text-ink uppercase outline-none focus:border-brand"
                />
                <Button type="submit" size="sm" className="w-full">
                    Join lobby
                </Button>
            </form>
        </Panel>
    );
}

/** `past` comes from getRehearsalHome(): the last few sessions you spoke in. */
export function PastSessionsCard({ past }) {
    return (
        <Panel
            title="Past sessions"
            action={
                <Link to="/rehearsal/history" className="text-xs font-semibold text-brand hover:underline">
                    See all
                </Link>
            }
        >
            {past.length === 0 ? (
                <p className="mt-3 text-xs text-muted">No rehearsals yet.</p>
            ) : (
                <ul className="mt-2 divide-y divide-divider">
                    {past.map((session) => (
                        <li key={session.id} className="flex items-center gap-3 py-3">
                            <div className="min-w-0 flex-1">
                                <Link
                                    to={session.report_url}
                                    className="block text-xs font-semibold text-ink hover:underline"
                                >
                                    {session.title}
                                </Link>
                                <p className="text-[11px] text-muted">
                                    {formatShortDay(session.started_at)} · your score{' '}
                                    <span className="font-semibold text-ink">{session.score}</span>
                                </p>
                            </div>
                            <Button to={session.new_attempt_url} variant="neutral" size="sm">
                                Start new attempt
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
        </Panel>
    );
}

const STEPS = [
    { title: 'Invite', text: 'Share the lobby link or code with anyone.' },
    { title: 'Assign parts', text: 'Give each member a section, or leave them as listeners.' },
    { title: 'Rehearse', text: 'Only the assigned speaker’s mic is on.' },
    { title: 'Review', text: 'Reports arrive after the rehearsal ends.' },
];

export function HowItWorks() {
    return (
        <Panel title="How a rehearsal works">
            <ol className="mt-3 space-y-3">
                {STEPS.map((step, index) => (
                    <li key={step.title} className="flex gap-3">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-dark text-[11px] font-semibold text-white">
                            {index + 1}
                        </span>
                        <span>
                            <span className="block text-xs font-semibold text-ink">{step.title}</span>
                            <span className="block text-[11px] text-muted">{step.text}</span>
                        </span>
                    </li>
                ))}
            </ol>
        </Panel>
    );
}