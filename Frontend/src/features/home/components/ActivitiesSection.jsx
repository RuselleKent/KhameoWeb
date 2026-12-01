// "My activities and events" with three views: List, Week and Month.
// The view is kept in the address (?view=week), so it survives a refresh and can be shared.

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import {
    addDays,
    addMonths,
    formatMonthYear,
    formatShortDay,
    monthGridLength,
    monthGridStart,
    startOfMonth,
    startOfWeek,
} from '../dates';
import { getEvents } from '../home.api';
import ActivityList from './ActivityList';
import MonthView from './MonthView';
import WeekView from './WeekView';

const VIEWS = [
    { id: 'list', label: 'List' },
    { id: 'week', label: 'Week' },
    { id: 'month', label: 'Month' },
];

/** `upcoming` (from getUpcomingEvents) feeds the List; Week and Month load their own date range. */
export default function ActivitiesSection({ upcoming }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const view = VIEWS.some((item) => item.id === searchParams.get('view')) ? searchParams.get('view') : 'list';
    // The day the Week or Month view is showing. Arrows move it; "Today" brings it back.
    const [anchor, setAnchor] = useState(() => new Date());

    function chooseView(id) {
        setSearchParams(id === 'list' ? {} : { view: id }, { replace: true });
    }

    /** Opens the Week view on the week of `day` (used when a day is clicked in the Month view). */
    function openWeek(day) {
        setAnchor(day);
        chooseView('week');
    }

    function move(direction) {
        setAnchor((current) => (view === 'week' ? addDays(current, 7 * direction) : addMonths(current, direction)));
    }

    return (
        <Panel
            title="My activities and events"
            action={
                <div role="tablist" aria-label="Calendar view" className="flex gap-1 rounded-full bg-divider/70 p-1">
                    {VIEWS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={view === item.id}
                            onClick={() => chooseView(item.id)}
                            className={cn(
                                'rounded-full px-4 py-1 text-xs font-semibold transition-colors',
                                view === item.id ? 'bg-brand-dark text-white' : 'text-muted hover:text-ink',
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            }
        >
            {view === 'list' && <ActivityList events={upcoming} />}
            {view !== 'list' && (
                <RangeView view={view} anchor={anchor} onMove={move} onToday={() => setAnchor(new Date())}>
                    {(events) =>
                        view === 'week' ? (
                            <WeekView weekStart={startOfWeek(anchor)} events={events} />
                        ) : (
                            <MonthView month={startOfMonth(anchor)} events={events} onOpenDay={openWeek} />
                        )
                    }
                </RangeView>
            )}
        </Panel>
    );
}

/**
 * Loads the events for the week or month around `anchor`, shows the ‹ Today › controls,
 * and hands the events to `children`.
 */
function RangeView({ view, anchor, onMove, onToday, children }) {
    const { from, to } = rangeFor(view, anchor);
    const key = `${from.toISOString()}|${to.toISOString()}`;
    const [result, setResult] = useState({ key: null, events: [], failed: false });

    useEffect(() => {
        let active = true;
        getEvents(from, to)
            .then((data) => active && setResult({ key, events: data.events, failed: false }))
            .catch(() => active && setResult({ key, events: [], failed: true }));
        return () => {
            active = false;
        };
        // `from` and `to` are rebuilt every render; `key` only changes when the range does.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const loading = result.key !== key;
    const label = view === 'week' ? weekLabel(from) : formatMonthYear(anchor);

    return (
        <>
            <div className="mt-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">{label}</p>
                <div className="flex items-center gap-1 text-xs">
                    <NavButton label={`Previous ${view}`} onClick={() => onMove(-1)}>
                        <ChevronLeft aria-hidden="true" className="size-4" />
                    </NavButton>
                    <button
                        type="button"
                        onClick={onToday}
                        className="rounded-md px-2 py-1 font-semibold text-ink hover:bg-canvas"
                    >
                        Today
                    </button>
                    <NavButton label={`Next ${view}`} onClick={() => onMove(1)}>
                        <ChevronRight aria-hidden="true" className="size-4" />
                    </NavButton>
                </div>
            </div>

            {result.failed && !loading ? (
                <p className="py-10 text-center text-sm text-muted">Couldn’t load your calendar. Try again later.</p>
            ) : (
                <div className={cn('mt-3 transition-opacity', loading && 'opacity-50')} aria-busy={loading}>
                    {children(loading ? [] : result.events)}
                </div>
            )}
        </>
    );
}

function NavButton({ label, onClick, children }) {
    return (
        <button type="button" aria-label={label} onClick={onClick} className="rounded-md p-1 text-ink hover:bg-canvas">
            {children}
        </button>
    );
}

/** The dates to load: Monday to next Monday, or every day of the month grid. */
function rangeFor(view, anchor) {
    if (view === 'week') {
        const from = startOfWeek(anchor);
        return { from, to: addDays(from, 7) };
    }
    const month = startOfMonth(anchor);
    const from = monthGridStart(month);
    return { from, to: addDays(from, monthGridLength(month)) };
}

/** "Week of Oct 26 – Nov 1, 2026" */
function weekLabel(monday) {
    const sunday = addDays(monday, 6);
    return `Week of ${formatShortDay(monday)} – ${formatShortDay(sunday)}, ${sunday.getFullYear()}`;
}