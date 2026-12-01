// FRONTEND ONLY: no backend yet. List view: a table of sessions, one page at a time, grouped by month.

import { Ellipsis, FileText, Lock, Play, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Pill from '../../groups/components/Pill';
import { formatChange, formatMonthYear, formatShortDay } from '../../home/dates';
import { formatLength, formatTries } from '../format';
import { getSessions } from '../library.api';
import { changeOf, kindOf, reportUrl, scoreColor, scoreOf, sourceLabel } from '../sessions';
import useKeyedLoad from '../useKeyedLoad';
import { LoadError, LoadingBox, NoSessions } from './LoadProblem';
import Pagination from './Pagination';
import { IconLink, RetryButton } from './SessionActions';
import SessionMenu from './SessionMenu';
import SourceIcon from './SourceIcon';

// What the little icons in the Actions column mean.
const LEGEND = [
    { icon: FileText, label: 'Open report' },
    { icon: Play, label: 'Listen' },
    { icon: RotateCcw, label: 'Try again / rehearse' },
    { icon: Lock, label: 'No attempts left' },
    { icon: Ellipsis, label: 'Transcript, compare, archive' },
];

/** `filters`, `page`, `perPage` and `onChange` come from useLibraryParams. */
export default function ListView({ filters, page, perPage, version, onChange, onArchive }) {
    const { data, loading, error, reload } = useKeyedLoad(
        `${JSON.stringify(filters)}|${page}|${perPage}|${version}`,
        () => getSessions({ ...filters, page, perPage }),
    );

    if (!data) return error ? <LoadError onRetry={reload} /> : <LoadingBox />;
    if (data.total === 0) return <NoSessions />;
    // A page past the end (after archiving, or an old link): offer the first page.
    if (data.sessions.length === 0) {
        return (
            <div className="rounded-card border border-divider bg-white py-12 text-center">
                <p className="text-sm font-semibold text-ink">This page is empty.</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={() => onChange({ page: 1 })}>
                    Back to page 1
                </Button>
            </div>
        );
    }

    return (
        <div className={cn('transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
            <div className="overflow-hidden rounded-card border border-divider bg-white">
                <table className="w-full text-left text-sm">
                    <thead className="bg-canvas text-[11px] text-muted">
                        <tr>
                            <th className="w-14 py-2.5">
                                <span className="sr-only">Source</span>
                            </th>
                            <th className="py-2.5 font-normal">Session</th>
                            <th className="w-20 py-2.5 font-normal">Date</th>
                            <th className="w-16 py-2.5 font-normal">Length</th>
                            <th className="w-36 py-2.5 font-normal">Attempts</th>
                            <th className="w-24 py-2.5 font-normal">Score</th>
                            <th className="w-40 py-2.5 pr-4 text-right font-normal">Actions</th>
                        </tr>
                    </thead>
                    {byMonth(data.sessions).map(([month, sessions]) => (
                        <tbody key={month}>
                            <tr>
                                <th colSpan={7} className="px-4 pt-3 pb-2 text-[11px] font-normal text-muted">
                                    {month}
                                </th>
                            </tr>
                            {sessions.map((session) => (
                                <SessionRow key={session.id} session={session} onArchive={onArchive} />
                            ))}
                        </tbody>
                    ))}
                </table>
                <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t border-divider px-4 py-3 text-[11px] text-muted">
                    {LEGEND.map(({ icon: Icon, label }) => (
                        <li key={label} className="flex items-center gap-1">
                            <Icon aria-hidden="true" className="size-3" />
                            {label}
                        </li>
                    ))}
                </ul>
            </div>

            <Pagination
                page={data.page}
                perPage={data.per_page}
                total={data.total}
                onPage={(next) => onChange({ page: next })}
                onPerPage={(size) => onChange({ per_page: size })}
            />
        </div>
    );
}

function SessionRow({ session, onArchive }) {
    const score = scoreOf(session);
    const change = changeOf(session);

    return (
        <tr className="border-t border-divider">
            <td className="py-3 pl-4">
                <SourceIcon kind={session.kind} logoUrl={session.group?.logo_url} />
            </td>
            <td className="py-3 pr-3">
                <Link to={reportUrl(session)} className="font-semibold text-ink hover:underline">
                    {session.title}
                </Link>
                <p className="truncate text-[11px] text-muted">
                    <span className={`font-semibold ${kindOf(session).text}`}>{sourceLabel(session)}</span> ·{' '}
                    {session.detail}
                </p>
            </td>
            <td className="py-3 text-xs text-ink">{formatShortDay(session.started_at)}</td>
            <td className="py-3 text-xs text-ink">{formatLength(session.duration_seconds)}</td>
            <td className="py-3">
                <AttemptDots attempts={session.attempts} />
            </td>
            <td className="py-3">
                <span className={`font-display text-lg ${scoreColor(score)}`}>{score}</span>
                {change != null && (
                    <Pill tone="success" className="ml-1.5">
                        {formatChange(change)}
                    </Pill>
                )}
            </td>
            <td className="py-3 pr-4">
                <div className="flex items-center justify-end gap-1.5">
                    <IconLink session={session} action="report" />
                    <IconLink session={session} action="listen" />
                    <RetryButton session={session} compact />
                    <SessionMenu session={session} onArchive={onArchive} />
                </div>
            </td>
        </tr>
    );
}

/** One round badge per attempt's score; the latest is dark. Then "2 tries". */
function AttemptDots({ attempts }) {
    return (
        <span className="flex items-center gap-1">
            {attempts.map((score, index) => {
                const latest = index === attempts.length - 1;
                return (
                    <span
                        key={index}
                        className={cn(
                            'grid size-6 place-items-center rounded-full text-[10px] font-semibold',
                            latest ? 'bg-brand-dark text-white' : 'bg-divider text-muted',
                        )}
                    >
                        {score}
                    </span>
                );
            })}
            <span className="ml-1 text-[11px] text-muted">{formatTries(attempts.length)}</span>
        </span>
    );
}

/** [["October 2026", [sessions…]], …] in the order the sessions came. */
function byMonth(sessions) {
    const groups = new Map();
    sessions.forEach((session) => {
        const month = formatMonthYear(session.started_at);
        groups.set(month, [...(groups.get(month) ?? []), session]);
    });
    return [...groups.entries()];
}