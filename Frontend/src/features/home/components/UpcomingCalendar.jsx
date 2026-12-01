// Right column "Calendar": the next few things on your schedule.

import { Link } from 'react-router-dom';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import { formatShortMonth, formatTime } from '../dates';
import { statusOf } from '../eventStatus';

const SHOWN = 4;

/** `events` are the upcoming events (soonest first). Each row opens the event's `url`. */
export default function UpcomingCalendar({ events }) {
    const shown = events.slice(0, SHOWN);

    return (
        <Panel title="Calendar">
            {shown.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Nothing coming up.</p>
            ) : (
                <ul className="mt-3 space-y-1">
                    {shown.map((event) => {
                        const status = statusOf(event);
                        const date = new Date(event.starts_at);
                        return (
                            <li key={event.id}>
                                <Link
                                    to={event.url}
                                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-canvas"
                                >
                                    <span className="grid w-10 shrink-0 rounded-lg bg-canvas py-1 text-center leading-tight">
                                        <span className="text-[10px] text-muted uppercase">
                                            {formatShortMonth(date)}
                                        </span>
                                        <span className="text-base font-semibold text-ink">{date.getDate()}</span>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-xs font-semibold text-ink">
                                            {event.title}
                                        </span>
                                        <span className="block truncate text-[11px] text-muted">
                                            {formatTime(date)} · {event.where}
                                        </span>
                                    </span>
                                    <Pill tone={status.tone}>{status.label}</Pill>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Panel>
    );
}