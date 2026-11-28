// FRONTEND ONLY: filter buttons. No backend calls.

import { cn } from '../../../lib/utils';

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'hosting', label: 'Hosting' },
    { id: 'joined', label: 'Joined' },
];

/**
 * All / Hosting / Joined switch with a count on each.
 *
 * <GroupFilterTabs value={filter} onChange={setFilter} counts={{ all: 2, hosting: 1, joined: 1 }} />
 */
export default function GroupFilterTabs({ value, onChange, counts }) {
    return (
        <div
            role="tablist"
            aria-label="Filter groups"
            className="flex h-12 shrink-0 items-center gap-1 rounded-xl border border-divider bg-white p-1"
        >
            {FILTERS.map((filter) => {
                const selected = value === filter.id;

                return (
                    <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChange(filter.id)}
                        className={cn(
                            'h-full rounded-lg px-3.5 text-sm transition-colors',
                            selected ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:text-ink',
                        )}
                    >
                        {filter.label} <span className="tabular-nums">{counts[filter.id]}</span>
                    </button>
                );
            })}
        </div>
    );
}