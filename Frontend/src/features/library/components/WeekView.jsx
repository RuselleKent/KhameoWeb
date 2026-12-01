// FRONTEND ONLY: no backend yet. Week view: seven day columns, Monday to Sunday, with a summary under them.

import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import { addDays, formatShortDay, formatWeekday, isSameDay, startOfWeek } from '../../home/dates';
import { averageOf, formatLength, formatSpeaking } from '../format';
import { getSessionsBetween } from '../library.api';
import { kindOf, reportUrl, scoreColor, scoreOf, sourceLabel } from '../sessions';
import useKeyedLoad from '../useKeyedLoad';
import { LoadError, LoadingBox } from './LoadProblem';
import RangeHeader from './RangeHeader';
import SourceIcon from './SourceIcon';

/** `anchor` is any day of the week to show; `onMove(±1)` and `onToday()` change it. */
export default function WeekView({ anchor, filters, version, onMove, onToday }) {
    const monday = startOfWeek(anchor);
    const nextMonday = addDays(monday, 7);
    const { data, loading, error, reload } = useKeyedLoad(
        `${monday.toISOString()}|${filters.source}|${filters.q}|${version}`,
        () => getSessionsBetween({ from: monday, to: nextMonday, source: filters.source, q: filters.q }),
    );

    const sessions = data && !loading ? data.sessions : [];
    const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
    const note = data && !loading ? weekNote(sessions) : 'Loading…';

    return (
        <div className="space-y-3">
            <RangeHeader title={weekTitle(monday)} note={note} unit="week" onMove={onMove} onToday={onToday} />

            {error && !data ? (
                <LoadError onRetry={reload} />
            ) : !data ? (
                <LoadingBox height="h-[260px]" />
            ) : (
                <>
                    <ol className={cn('grid grid-cols-7 gap-2 transition-opacity', loading && 'opacity-60')}>
                        {days.map((day) => (
                            <DayColumn
                                key={day.toISOString()}
                                day={day}
                                sessions={sessions.filter((session) => isSameDay(session.started_at, day))}
                            />
                        ))}
                    </ol>
                    {sessions.length > 0 && <WeekSummary sessions={sessions} />}
                </>
            )}
        </div>
    );
}

function DayColumn({ day, sessions }) {
    const isToday = isSameDay(day, new Date());

    return (
        <li
            className={cn(
                'min-h-[240px] rounded-xl border p-2',
                isToday ? 'border-brand bg-brand-soft' : 'border-divider bg-white/60',
            )}
        >
            <p className="px-1 text-[11px] text-muted">
                {formatWeekday(day)} <span className="text-sm font-semibold text-ink">{day.getDate()}</span>
            </p>
            {sessions.length === 0 ? (
                <p className="mt-2 px-1 text-[11px] text-muted">No sessions</p>
            ) : (
                <ul className="mt-2 space-y-2">
                    {sessions.map((session) => (
                        <li key={session.id}>
                            <SessionTile session={session} />
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}

/** Icon and score, title, then "Solo practice · 3:05". Opens the report. */
function SessionTile({ session }) {
    const score = scoreOf(session);

    return (
        <Link
            to={reportUrl(session)}
            className="block rounded-lg border border-divider bg-white p-2 hover:border-brand"
        >
            <span className="flex items-center gap-1.5">
                <SourceIcon kind={session.kind} logoUrl={session.group?.logo_url} className="size-6 rounded-md" />
                <span className={`text-sm font-semibold ${scoreColor(score)}`}>{score}</span>
            </span>
            <span className="mt-1.5 block text-xs leading-snug font-semibold text-ink">{session.title}</span>
            <span className={`mt-0.5 block text-[10px] leading-snug ${kindOf(session).text}`}>
                {sourceLabel(session)} · {formatLength(session.duration_seconds)}
            </span>
        </Link>
    );
}

/** The box under the days: count, average, time speaking and the most practiced source. */
function WeekSummary({ sessions }) {
    const items = [
        { label: 'This week', value: `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}` },
        { label: 'Average score', value: averageOf(sessions.map(scoreOf)) },
        {
            label: 'Time speaking',
            value: formatSpeaking(sessions.reduce((sum, session) => sum + session.duration_seconds, 0)),
        },
        { label: 'Most practiced', value: mostPracticed(sessions) },
    ];

    return (
        <dl className="flex gap-8 rounded-card border border-divider bg-white px-4 py-3">
            {items.map((item) => (
                <div key={item.label}>
                    <dt className="text-[11px] text-muted">{item.label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-ink">{item.value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** "Oct 19 – 25, 2026", or "Nov 30 – Dec 6, 2026" across two months. */
function weekTitle(monday) {
    const sunday = addDays(monday, 6);
    const end = monday.getMonth() === sunday.getMonth() ? sunday.getDate() : formatShortDay(sunday);
    return `${formatShortDay(monday)} – ${end}, ${sunday.getFullYear()}`;
}

function weekNote(sessions) {
    if (sessions.length === 0) return 'No sessions';
    const count = `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`;
    return `${count} · average ${averageOf(sessions.map(scoreOf))}`;
}

/** "Solo practice · 3": the source used most this week. */
function mostPracticed(sessions) {
    const counts = new Map();
    sessions.forEach((session) => {
        const label = sourceLabel(session);
        counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    const [label, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return `${label} · ${count}`;
}