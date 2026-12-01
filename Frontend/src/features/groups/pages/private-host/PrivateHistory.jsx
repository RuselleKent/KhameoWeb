// FRONTEND ONLY: no backend yet (getHistory in privateSettings.api.js answers from sample data).
// Settings / All history for a private group (/groups/:groupId/settings/history): every change, who made
// it, and links to what it changed. Read-only. The filters and page are kept in the address (?type=&page=).

import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import { formatShortDay, formatTime, isSameDay } from '../../../home/dates';
import PrivateSettingsNav from './PrivateSettingsNav';
import { getHistory } from './privateSettings.api';

const TYPES = [
    { id: 'all', label: 'All' },
    { id: 'members', label: 'Members' },
    { id: 'activities', label: 'Activities' },
    { id: 'settings', label: 'Settings' },
];

const RANGES = [
    { id: '7', label: 'Last 7 days' },
    { id: '30', label: 'Last 30 days' },
    { id: '90', label: 'Last 90 days' },
    { id: 'all', label: 'All time' },
];

export default function PrivateHistory() {
    const { groupId } = useParams();
    const [params, setParams] = useSearchParams();
    const filters = {
        type: params.get('type') ?? 'all',
        actor: params.get('actor') ?? 'anyone',
        days: params.get('days') ?? '30',
        page: Number(params.get('page')) || 1,
    };
    const history = useHistory(groupId, filters);

    /** Changes a filter (and goes back to page 1 unless the page itself changed). */
    function update(changes) {
        setParams(
            (current) => {
                const next = new URLSearchParams(current);
                Object.entries(changes).forEach(([key, value]) => next.set(key, String(value)));
                if (!('page' in changes)) next.delete('page');
                return next;
            },
            { replace: true },
        );
    }

    const selectClass = 'h-9 rounded-xl border border-divider bg-white px-3 text-xs font-semibold text-ink';

    return (
        <div className="grid grid-cols-[260px_1fr] items-start gap-4">
            <PrivateSettingsNav />

            <Panel
                title="All history"
                subtitle="Every event links to the person, activity or setting it changed. Cannot be edited or deleted."
            >
                <div className="mt-4 flex flex-wrap gap-2">
                    <div
                        role="tablist"
                        aria-label="Event type"
                        className="flex gap-1 rounded-xl border border-divider p-1"
                    >
                        {TYPES.map((type) => (
                            <button
                                key={type.id}
                                type="button"
                                role="tab"
                                aria-selected={filters.type === type.id}
                                onClick={() => update({ type: type.id })}
                                className={cn(
                                    'rounded-lg px-3 py-1 text-xs font-semibold',
                                    filters.type === type.id
                                        ? 'bg-accent-soft text-[#B84A0F]'
                                        : 'text-ink hover:bg-canvas',
                                )}
                            >
                                {type.label}
                            </button>
                        ))}
                    </div>
                    <select
                        aria-label="Who did it"
                        value={filters.actor}
                        onChange={(event) => update({ actor: event.target.value })}
                        className={selectClass}
                    >
                        <option value="anyone">Anyone</option>
                        {(history.data?.actors ?? []).map((actor) => (
                            <option key={actor}>{actor}</option>
                        ))}
                    </select>
                    <select
                        aria-label="When"
                        value={filters.days}
                        onChange={(event) => update({ days: event.target.value })}
                        className={selectClass}
                    >
                        {RANGES.map((range) => (
                            <option key={range.id} value={range.id}>
                                {range.label}
                            </option>
                        ))}
                    </select>
                </div>

                {history.failed && !history.data ? (
                    <p className="py-10 text-center text-sm text-danger">Couldn’t load the history. Try again later.</p>
                ) : !history.data ? (
                    <p className="py-10 text-center text-sm text-muted">Loading…</p>
                ) : history.data.total === 0 ? (
                    <p className="py-10 text-center text-sm text-muted">No events match these filters.</p>
                ) : (
                    <div className={cn('transition-opacity', history.loading && 'opacity-60')}>
                        <table className="mt-4 w-full text-left text-xs">
                            <thead className="text-[11px] text-muted">
                                <tr className="border-b border-divider">
                                    <th className="w-40 py-2 font-normal">When</th>
                                    <th className="py-2 font-normal">Event</th>
                                    <th className="w-44 py-2 font-normal">Actor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.data.events.map((event) => (
                                    <tr key={event.id} className="border-b border-divider">
                                        <td className="py-2 text-ink">{formatWhen(event.at)}</td>
                                        <td className="py-2 text-ink">
                                            {event.text}{' '}
                                            {event.target && (
                                                <Link
                                                    to={event.target.url}
                                                    className="inline-flex items-center gap-0.5 font-semibold text-[#B84A0F] hover:underline"
                                                >
                                                    {event.target.label}
                                                    <ArrowRight aria-hidden="true" className="size-3" />
                                                </Link>
                                            )}
                                            {event.after}
                                        </td>
                                        <td className="py-2 text-ink">{event.actor}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <Pager
                            page={history.data.page}
                            perPage={history.data.per_page}
                            total={history.data.total}
                            onPage={(page) => update({ page })}
                        />
                    </div>
                )}
            </Panel>
        </div>
    );
}

function Pager({ page, perPage, total, onPage }) {
    const pages = Math.max(1, Math.ceil(total / perPage));
    const from = (page - 1) * perPage + 1;
    const to = Math.min(page * perPage, total);
    const button =
        'grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-xs font-semibold disabled:opacity-40';

    return (
        <div className="mt-4 flex items-center justify-between text-xs">
            <p className="text-muted">
                Showing {from}–{to} of {total} events
            </p>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => onPage(page - 1)}
                    className={cn(button, 'border-divider text-ink')}
                >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                </button>
                {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
                    <button
                        key={number}
                        type="button"
                        aria-current={number === page ? 'page' : undefined}
                        onClick={() => onPage(number)}
                        className={cn(
                            button,
                            number === page ? 'border-brand-dark bg-brand-dark text-white' : 'border-divider text-ink',
                        )}
                    >
                        {number}
                    </button>
                ))}
                <button
                    type="button"
                    aria-label="Next page"
                    disabled={page >= pages}
                    onClick={() => onPage(page + 1)}
                    className={cn(button, 'border-divider text-ink')}
                >
                    <ChevronRight aria-hidden="true" className="size-4" />
                </button>
            </div>
        </div>
    );
}

/** "Today 4:12 PM" or "Oct 24". */
function formatWhen(value) {
    return isSameDay(value, new Date()) ? `Today ${formatTime(value)}` : formatShortDay(value);
}

/** Loads the history for the current filters; keeps the last answer on screen while the next one loads. */
function useHistory(groupId, filters) {
    const key = JSON.stringify(filters);
    const [state, setState] = useState({ key: null, data: null, failed: false });

    useEffect(() => {
        let active = true;
        const days = filters.days === 'all' ? 'all' : Number(filters.days);
        getHistory(groupId, { ...filters, days })
            .then((data) => active && setState({ key, data, failed: false }))
            .catch(() => active && setState((current) => ({ ...current, key, failed: true })));
        return () => {
            active = false;
        };
        // `filters` is rebuilt every render; `key` changes exactly when it does.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupId, key]);

    return { data: state.data, failed: state.failed, loading: state.key !== key };
}