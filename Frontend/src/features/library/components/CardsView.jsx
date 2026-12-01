// FRONTEND ONLY: no backend yet. Cards view: 9 sessions at a time, with "Show more" for the next 9.

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { getSessions } from '../library.api';
import useKeyedLoad from '../useKeyedLoad';
import { LoadError, LoadingBox, NoSessions } from './LoadProblem';
import SessionCard from './SessionCard';

const STEP = 9;

/** `filters` from useLibraryParams; `version` changes after an archive so the list loads again. */
export default function CardsView({ filters, version, onArchive }) {
    // How many cards to show. Starts again at 9 when the filters change.
    const filterKey = JSON.stringify(filters);
    const [shown, setShown] = useState({ filterKey, count: STEP });
    const count = shown.filterKey === filterKey ? shown.count : STEP;

    const { data, loading, error, reload } = useKeyedLoad(`${filterKey}|${count}|${version}`, () =>
        getSessions({ ...filters, page: 1, perPage: count }),
    );

    if (!data) return error ? <LoadError onRetry={reload} /> : <LoadingBox />;
    if (data.total === 0) return <NoSessions />;

    const remaining = data.total - data.sessions.length;

    return (
        <div className={cn('transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
            <ul className="grid grid-cols-3 gap-3">
                {data.sessions.map((session) => (
                    <li key={session.id} className="flex">
                        <SessionCard session={session} onArchive={onArchive} />
                    </li>
                ))}
            </ul>

            {remaining > 0 && (
                <button
                    type="button"
                    disabled={loading}
                    onClick={() => setShown({ filterKey, count: count + STEP })}
                    className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-divider bg-white text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-60"
                >
                    Show {Math.min(STEP, remaining)} more sessions
                    <ChevronDown aria-hidden="true" className="size-3.5" />
                </button>
            )}
            <p className="mt-3 text-[11px] text-muted">
                {remaining > 0
                    ? `Showing ${data.sessions.length} of ${data.total} sessions · switch to List to page through all of them.`
                    : `Showing all ${data.total} sessions.`}
            </p>
        </div>
    );
}