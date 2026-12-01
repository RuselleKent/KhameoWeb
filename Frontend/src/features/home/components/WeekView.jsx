// Week view of "My activities and events": seven columns, Monday to Sunday.

import { Link } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import Pill from '../../groups/components/Pill';
import { addDays, formatTime, formatWeekday, isSameDay } from '../dates';
import { statusOf } from '../eventStatus';

/** `weekStart` is the Monday; `events` are the events of that week. */
export default function WeekView({ weekStart, events }) {
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

    return (
        <ol className="grid grid-cols-7 gap-2">
            {days.map((day) => {
                const isToday = isSameDay(day, today);
                const dayEvents = events.filter((event) => isSameDay(event.starts_at, day));
                return (
                    <li
                        key={day.toISOString()}
                        className={cn('min-h-[180px] rounded-xl p-2', isToday ? 'bg-brand-soft' : 'bg-canvas')}
                    >
                        <p className="flex items-center gap-1.5 px-1 text-xs text-muted">
                            {formatWeekday(day)}
                            <span className="font-semibold text-ink">{day.getDate()}</span>
                            {isToday && <Pill tone="success">Today</Pill>}
                        </p>
                        {dayEvents.length === 0 ? (
                            <p className="mt-2 px-1 text-[11px] text-muted">Nothing scheduled</p>
                        ) : (
                            <ul className="mt-2 space-y-2">
                                {dayEvents.map((event) => (
                                    <li key={event.id}>
                                        <EventCard event={event} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

/** One event in a day column: time, title, where, and its status (or score for past sessions). */
function EventCard({ event }) {
    const status = statusOf(event);

    return (
        <Link
            to={event.url}
            className={cn('block rounded-lg border-l-2 bg-white p-2 shadow-sm hover:shadow', status.edge)}
        >
            <span className="block text-[11px] text-muted">{formatTime(event.starts_at)}</span>
            <span className="block text-xs leading-snug font-semibold text-ink">{event.title}</span>
            <span className="block truncate text-[11px] text-muted">{event.where}</span>
            <span className="mt-1 block">
                {event.score != null ? (
                    <Pill>Score {event.score}</Pill>
                ) : (
                    <Pill tone={status.tone}>{status.label}</Pill>
                )}
            </span>
        </Link>
    );
}