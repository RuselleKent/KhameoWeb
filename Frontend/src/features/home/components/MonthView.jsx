// Month view of "My activities and events": whole weeks, Monday to Sunday, covering the month.

import { cn } from '../../../lib/utils';
import { addDays, formatTime, isSameDay, monthGridLength, monthGridStart } from '../dates';
import { statusOf } from '../eventStatus';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// How many events fit in a day box before "+N more".
const PER_DAY = 2;

/**
 * `month` is the 1st of the month shown; `events` cover the whole grid.
 * Clicking a day calls `onOpenDay(day)`, which opens the Week view on that week.
 */
export default function MonthView({ month, events, onOpenDay }) {
    const today = new Date();
    const first = monthGridStart(month);
    const days = Array.from({ length: monthGridLength(month) }, (_, index) => addDays(first, index));

    return (
        <>
            <div className="grid grid-cols-7 gap-2 text-xs text-muted">
                {WEEKDAYS.map((name) => (
                    <span key={name} className="px-1">
                        {name}
                    </span>
                ))}
            </div>
            <ol className="mt-1 grid grid-cols-7 gap-2">
                {days.map((day) => {
                    const inMonth = day.getMonth() === month.getMonth();
                    const isToday = isSameDay(day, today);
                    const dayEvents = events.filter((event) => isSameDay(event.starts_at, day));
                    const extra = dayEvents.length - PER_DAY;
                    return (
                        <li key={day.toISOString()}>
                            <button
                                type="button"
                                onClick={() => onOpenDay(day)}
                                aria-label={`${day.toDateString()}, ${dayEvents.length} events`}
                                className={cn(
                                    'flex h-24 w-full flex-col rounded-xl border p-1.5 text-left transition-colors hover:border-brand',
                                    isToday && 'border-brand bg-brand-soft',
                                    !isToday && inMonth && 'border-divider bg-white',
                                    !inMonth && 'border-transparent bg-canvas text-muted',
                                )}
                            >
                                <span className={cn('px-1 text-xs', isToday ? 'font-semibold text-brand' : 'text-ink')}>
                                    {day.getDate()}
                                </span>
                                <span className="mt-1 space-y-1">
                                    {dayEvents.slice(0, PER_DAY).map((event) => (
                                        <EventLine key={event.id} event={event} />
                                    ))}
                                    {extra > 0 && (
                                        <span className="block px-1 text-[10px] text-muted">+{extra} more</span>
                                    )}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
            <p className="mt-3 text-xs text-muted">Past sessions show your score. Tap a day to see its activities.</p>
        </>
    );
}

/** "• 3:00 PM · Thesis defense…" or, for a past session, "• Score 70 · Thesis defense…". */
function EventLine({ event }) {
    const status = statusOf(event);
    const lead = event.score != null ? `Score ${event.score}` : formatTime(event.starts_at);

    return (
        <span className="flex items-center gap-1 rounded-md bg-canvas px-1 py-0.5 text-[10px] text-ink">
            <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', status.dot)} />
            <span className="truncate">
                {lead} · {event.title}
            </span>
        </span>
    );
}