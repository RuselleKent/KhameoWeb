// FRONTEND ONLY: no backend yet (getHistory in rehearsal.api.js answers from sample data for now).
// Rehearsal history (/rehearsal/history): your past live rehearsals, your score as a speaker, and what's next.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import { formatShortDay, formatShortMonth } from '../../home/dates';
import { formatLength } from '../../library/format';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { getHistory } from '../rehearsal.api';
import { lobbyUrl } from '../sessionText';

export default function RehearsalHistory() {
    const { data, loading, error, reload } = useLoad(getHistory);
    const [mode, setMode] = useState('all');

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Rehearsal history · Khameo</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs text-muted">
                        <Link to="/rehearsal" className="hover:text-ink">
                            Live Rehearsal
                        </Link>
                        {' / History'}
                    </p>
                    <h1 className="mt-1 text-[32px] leading-tight text-ink">Rehearsal history</h1>
                    <p className="mt-1 text-sm text-muted">Your live rehearsals and their reports</p>
                </div>
                <Button to="/rehearsal/new/setup" size="sm">
                    <Plus aria-hidden="true" className="size-4" />
                    New rehearsal
                </Button>
            </header>

            <div className="mt-5">
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {data && (
                        <>
                            <ModeChips sessions={data.sessions} value={mode} onChange={setMode} />
                            <div className="mt-4 grid grid-cols-[1fr_340px] items-start gap-4">
                                <HistoryTable
                                    sessions={data.sessions.filter(
                                        (session) => mode === 'all' || session.mode === mode,
                                    )}
                                />
                                <aside className="space-y-4">
                                    <ScoreBars sessions={data.sessions} insight={data.insight} />
                                    <Upcoming sessions={data.upcoming} />
                                </aside>
                            </div>
                        </>
                    )}
                </LoadState>
            </div>
        </section>
    );
}

/** "All · 4", then one chip per delivery mode found in the sessions. */
function ModeChips({ sessions, value, onChange }) {
    const modes = [...new Set(sessions.map((session) => session.mode))];
    const chips = [
        { id: 'all', label: `All · ${sessions.length}` },
        ...modes.map((mode) => ({ id: mode, label: mode })),
    ];

    return (
        <div className="flex gap-2">
            {chips.map((chip) => (
                <button
                    key={chip.id}
                    type="button"
                    aria-pressed={value === chip.id}
                    onClick={() => onChange(chip.id)}
                    className={cn(
                        'rounded-full px-3 py-1 text-xs font-semibold',
                        value === chip.id ? 'bg-brand-dark text-white' : 'bg-white text-ink hover:bg-divider/60',
                    )}
                >
                    {chip.label}
                </button>
            ))}
        </div>
    );
}

function HistoryTable({ sessions }) {
    if (sessions.length === 0) {
        return (
            <Panel>
                <p className="py-10 text-center text-sm text-muted">No rehearsals with this mode yet.</p>
            </Panel>
        );
    }

    return (
        <Panel>
            <table className="w-full text-left text-sm">
                <thead className="text-[11px] text-muted">
                    <tr>
                        <th className="pb-2 font-normal">Date</th>
                        <th className="pb-2 font-normal">Rehearsal</th>
                        <th className="pb-2 font-normal">Mode</th>
                        <th className="pb-2 font-normal">Time</th>
                        <th className="pb-2 font-normal">Speakers</th>
                        <th className="pb-2 font-normal">Your score</th>
                        <th className="pb-2">
                            <span className="sr-only">Report</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {sessions.map((session) => (
                        <tr key={session.id} className="border-t border-divider">
                            <td className="py-3 text-xs text-ink">{formatShortDay(session.started_at)}</td>
                            <td className="py-3 text-xs font-semibold text-ink">{session.title}</td>
                            <td className="py-3 text-xs text-ink">{session.mode}</td>
                            <td className="py-3 text-xs text-ink">{formatLength(session.duration_seconds)}</td>
                            <td className="py-3 text-xs text-ink">
                                {session.speakers} of {session.speakers_total}
                            </td>
                            <td className="py-3 text-sm font-semibold text-brand">{session.score}</td>
                            <td className="py-3 text-right">
                                <Button to={session.report_url} variant="neutral" size="sm">
                                    View report
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Panel>
    );
}

/** One bar per session (oldest to newest), the latest one dark. */
function ScoreBars({ sessions, insight }) {
    const oldestFirst = [...sessions].reverse();
    if (oldestFirst.length === 0) return null;

    const first = oldestFirst[0];
    const last = oldestFirst[oldestFirst.length - 1];
    const change = last.score - first.score;
    const trend =
        change > 0
            ? `Up ${change} points since ${formatShortDay(first.started_at)}.`
            : change < 0
              ? `Down ${-change} points since ${formatShortDay(first.started_at)}.`
              : `Steady since ${formatShortDay(first.started_at)}.`;
    const low = Math.min(...oldestFirst.map((session) => session.score)) - 20;

    return (
        <Panel title="Your score as a speaker">
            <ol className="mt-4 flex h-40 items-end gap-3" aria-label="Scores, oldest to newest">
                {oldestFirst.map((session, index) => {
                    const latest = index === oldestFirst.length - 1;
                    const height = ((session.score - low) / (100 - low)) * 100;
                    return (
                        <li key={session.id} className="flex h-full flex-1 flex-col items-center justify-end">
                            <span className="mb-1 text-xs font-semibold text-ink">{session.score}</span>
                            <span
                                className={cn('w-full rounded-lg', latest ? 'bg-[#2E7D5B]' : 'bg-[#BFDDD3]')}
                                style={{ height: `${height}%` }}
                            />
                            <span className="mt-1.5 text-[10px] text-muted">{formatShortDay(session.started_at)}</span>
                        </li>
                    );
                })}
            </ol>
            <p className="mt-3 text-[11px] text-muted">
                {trend} {insight}
            </p>
        </Panel>
    );
}

function Upcoming({ sessions }) {
    return (
        <Panel title="Upcoming">
            {sessions.length === 0 ? (
                <p className="mt-3 text-xs text-muted">Nothing scheduled.</p>
            ) : (
                <ul className="mt-3 space-y-2">
                    {sessions.map((session) => {
                        const date = new Date(session.starts_at);
                        return (
                            <li key={session.id}>
                                <Link to={lobbyUrl(session.id)} className="flex items-center gap-3 hover:opacity-80">
                                    <span className="grid w-10 shrink-0 rounded-lg bg-canvas py-1 text-center leading-tight">
                                        <span className="text-[10px] text-muted uppercase">
                                            {formatShortMonth(date)}
                                        </span>
                                        <span className="text-base font-semibold text-ink">{date.getDate()}</span>
                                    </span>
                                    <span>
                                        <span className="block text-xs font-semibold text-ink">{session.title}</span>
                                        <span className="block text-[11px] text-[#C25E1F]">
                                            Needs setup · {session.invites_sent ? 'invites sent' : 'invites not sent'}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Panel>
    );
}