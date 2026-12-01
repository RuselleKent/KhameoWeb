// FRONTEND ONLY: no backend yet. "Scheduled sessions": your other upcoming rehearsals, with setup progress.

import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import { formatShortMonth } from '../../home/dates';
import { assignedCount, lobbyUrl } from '../sessionText';
import Avatar from './Avatar';

/** `sessions` and `moreThisWeek` come from getRehearsalHome(). */
export default function ScheduledSessions({ sessions, moreThisWeek }) {
    return (
        <Panel
            title="Scheduled sessions"
            action={moreThisWeek > 0 && <span className="text-xs text-muted">{moreThisWeek} more this week</span>}
        >
            <nav aria-label="Sessions" className="mt-3 flex gap-1 border-b border-divider text-sm">
                <span aria-current="page" className="border-b-2 border-accent px-3 pb-2 font-semibold text-ink">
                    Scheduled
                </span>
                <Link to="/rehearsal/history" className="px-3 pb-2 text-muted hover:text-ink">
                    Past sessions
                </Link>
            </nav>

            {sessions.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">Nothing else scheduled.</p>
            ) : (
                <ul className="mt-4 grid grid-cols-2 gap-3">
                    {sessions.map((session) => (
                        <li key={session.id}>
                            <SessionCard session={session} />
                        </li>
                    ))}
                </ul>
            )}
        </Panel>
    );
}

function SessionCard({ session }) {
    const date = new Date(session.starts_at);
    const assigned = assignedCount(session.parts);
    const total = session.parts.length;
    const ready = assigned === total && session.invites_sent;

    return (
        <article className="rounded-xl border border-divider p-4">
            <header className="flex items-start gap-3">
                <span className="grid w-11 shrink-0 rounded-lg bg-canvas py-1 text-center leading-tight">
                    <span className="text-[10px] text-muted uppercase">{formatShortMonth(date)}</span>
                    <span className="text-lg font-semibold text-ink">{date.getDate()}</span>
                </span>
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-ink">{session.title}</h3>
                    <p className="text-xs text-muted">{session.where}</p>
                </div>
                <Pill tone={ready ? 'success' : 'warning'}>{ready ? 'Ready' : 'Needs setup'}</Pill>
            </header>

            <div className="mt-4 flex items-center justify-between">
                <span className="flex -space-x-2">
                    {session.members.map((member) => (
                        <Avatar key={member.id} person={member} className="size-7 text-[10px] ring-2 ring-white" />
                    ))}
                </span>
                <span className="text-xs text-muted">{session.invites_sent ? 'Invites sent' : 'Invites not sent'}</span>
            </div>

            <div className="mt-3 flex justify-between text-xs">
                <span className="text-muted">Parts assigned</span>
                <span className="text-ink">
                    {assigned} of {total}
                </span>
            </div>
            <span
                role="meter"
                aria-label="Parts assigned"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={assigned}
                className="mt-1 block h-1.5 overflow-hidden rounded-full bg-divider"
            >
                <span
                    className="block h-full rounded-full bg-brand-dark"
                    style={{ width: `${(assigned / total) * 100}%` }}
                />
            </span>

            <div className="mt-4 flex gap-2">
                <Button to={lobbyUrl(session.id, 'invite')} size="sm">
                    Invite members
                </Button>
                <Button to={lobbyUrl(session.id, 'parts')} variant="neutral" size="sm">
                    Assign parts
                </Button>
            </div>
        </article>
    );
}