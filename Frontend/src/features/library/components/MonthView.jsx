// FRONTEND ONLY: no backend yet. Month view: whole weeks, Monday to Sunday; each session opens its report.

import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import {
    addDays,
    addMonths,
    formatMonthYear,
    isSameDay,
    monthGridLength,
    monthGridStart,
    startOfMonth,
} from '../../home/dates';
import { getSessionsBetween } from '../library.api';
import { reportUrl, scoreColor, scoreOf } from '../sessions';
import useKeyedLoad from '../useKeyedLoad';
import { LoadError, LoadingBox } from './LoadProblem';
import RangeHeader from './RangeHeader';
import SourceIcon from './SourceIcon';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Sessions that fit in a day box before "+N more".
const PER_DAY = 2;

/** `anchor` is any day of the month to show; `sources` (from getLibrary) feed the legend. */
export default function MonthView({ anchor, filters, sources, version, onMove, onToday }) {
    const month = startOfMonth(anchor);
    const { data, loading, error, reload } = useKeyedLoad(
        `${month.toISOString()}|${filters.source}|${filters.q}|${version}`,
        () => getSessionsBetween({ from: month, to: addMonths(month, 1), source: filters.source, q: filters.q }),
    );

    const sessions = data && !loading ? data.sessions : [];
    const first = monthGridStart(month);
    const days = Array.from({ length: monthGridLength(month) }, (_, index) => addDays(first, index));
    const count = `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`;
    const note = data && !loading ? `${count} · tap a session to open its report` : 'Loading…';

    return (
        <div className="space-y-3">
            <RangeHeader title={formatMonthYear(month)} note={note} unit="month" onMove={onMove} onToday={onToday} />

            {error && !data ? (
                <LoadError onRetry={reload} />
            ) : !data ? (
                <LoadingBox />
            ) : (
                <div
                    className={cn(
                        'rounded-card border border-divider bg-white p-3 transition-opacity',
                        loading && 'opacity-60',
                    )}
                >
                    <div className="grid grid-cols-7 gap-2 px-1 text-[11px] text-muted">
                        {WEEKDAYS.map((name) => (
                            <span key={name}>{name}</span>
                        ))}
                    </div>
                    <ol className="mt-1.5 grid grid-cols-7 gap-2">
                        {days.map((day) => (
                            <DayBox
                                key={day.toISOString()}
                                day={day}
                                inMonth={day.getMonth() === month.getMonth()}
                                sessions={sessions.filter((session) => isSameDay(session.started_at, day))}
                            />
                        ))}
                    </ol>
                </div>
            )}

            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                {sources.map((source) => (
                    <li key={source.id} className="flex items-center gap-1.5">
                        <SourceIcon kind={source.kind} logoUrl={source.logo_url} className="size-4 rounded" />
                        {source.label}
                    </li>
                ))}
                <li>· the number is your latest score</li>
            </ul>
        </div>
    );
}

function DayBox({ day, inMonth, sessions }) {
    const isToday = inMonth && isSameDay(day, new Date());
    const extra = sessions.length - PER_DAY;

    return (
        <li
            className={cn(
                'h-24 rounded-xl border p-1.5',
                isToday && 'border-brand bg-brand-soft',
                !isToday && inMonth && 'border-divider bg-white',
                !inMonth && 'border-transparent bg-canvas',
            )}
        >
            <span
                className={cn(
                    'px-1 text-xs',
                    isToday && 'font-semibold text-brand',
                    !isToday && (inMonth ? 'text-ink' : 'text-muted/60'),
                )}
            >
                {day.getDate()}
            </span>
            {inMonth && (
                <span className="mt-1 block space-y-1">
                    {sessions.slice(0, PER_DAY).map((session) => (
                        <SessionChip key={session.id} session={session} />
                    ))}
                    {extra > 0 && <span className="block px-1 text-[10px] text-muted">+{extra} more</span>}
                </span>
            )}
        </li>
    );
}

/** Icon, title and score in one line. */
function SessionChip({ session }) {
    const score = scoreOf(session);

    return (
        <Link
            to={reportUrl(session)}
            className="flex items-center gap-1 rounded-md border border-divider bg-white px-1 py-0.5 text-[10px] hover:border-brand"
        >
            <SourceIcon kind={session.kind} logoUrl={session.group?.logo_url} className="size-3.5 rounded" />
            <span className="min-w-0 flex-1 truncate text-ink">{session.title}</span>
            <span className={`font-semibold ${scoreColor(score)}`}>{score}</span>
        </Link>
    );
}