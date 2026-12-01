// FRONTEND ONLY: no backend yet. Source chips (All, Solo, Live rehearsal, each group), search and sort.

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { SORTS } from '../useLibraryParams';
import SourceIcon from './SourceIcon';

// How long to wait after the last key before searching.
const SEARCH_DELAY_MS = 300;

/**
 * `sources` and `total` come from getLibrary(); `filters` and `onChange` from useLibraryParams.
 * `showSort` is off on the Week and Month views, which are always in date order.
 */
export default function LibraryFilters({ sources, total, filters, onChange, showSort }) {
    return (
        <div className="flex items-center gap-2">
            <div className="flex shrink-0 gap-2">
                <Chip selected={filters.source === 'all'} onClick={() => onChange({ source: 'all' })}>
                    All <Count selected={filters.source === 'all'}>{total}</Count>
                </Chip>
                {sources.map((source) => {
                    const selected = filters.source === source.id;
                    return (
                        <Chip key={source.id} selected={selected} onClick={() => onChange({ source: source.id })}>
                            <SourceIcon kind={source.kind} logoUrl={source.logo_url} className="size-5 rounded-md" />
                            {shortLabel(source)}
                            <Count selected={selected}>{source.count}</Count>
                        </Chip>
                    );
                })}
            </div>

            <SearchBox value={filters.q} onSearch={(q) => onChange({ q })} />

            {showSort && (
                <select
                    aria-label="Sort sessions"
                    value={filters.sort}
                    onChange={(event) => onChange({ sort: event.target.value })}
                    className="h-9 shrink-0 rounded-xl border border-divider bg-white px-3 text-xs font-semibold text-ink"
                >
                    {SORTS.map((sort) => (
                        <option key={sort.id} value={sort.id}>
                            {sort.label}
                        </option>
                    ))}
                </select>
            )}
        </div>
    );
}

/** "Solo" instead of "Solo practice" on the chip; groups keep their name. */
function shortLabel(source) {
    return source.kind === 'solo' ? 'Solo' : source.label;
}

function Chip({ selected, onClick, children }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={cn(
                'flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap',
                selected ? 'border-ink bg-ink text-white' : 'border-divider bg-white text-ink hover:bg-canvas',
            )}
        >
            {children}
        </button>
    );
}

function Count({ selected, children }) {
    return <span className={cn('font-normal', selected ? 'text-white/70' : 'text-muted')}>{children}</span>;
}

/** Search field that waits for a pause in typing before it searches. */
function SearchBox({ value, onSearch }) {
    const [text, setText] = useState(value);

    // Keep the box in step when the search changes from outside (back button, a shared link).
    const [lastValue, setLastValue] = useState(value);
    if (value !== lastValue) {
        setLastValue(value);
        setText(value);
    }

    useEffect(() => {
        if (text === value) return undefined;
        const timer = setTimeout(() => onSearch(text), SEARCH_DELAY_MS);
        return () => clearTimeout(timer);
    }, [text, value, onSearch]);

    return (
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-divider bg-white px-3">
            <Search aria-hidden="true" className="size-4 shrink-0 text-muted" />
            <input
                type="search"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Search titles or words you said"
                aria-label="Search sessions"
                className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-muted"
            />
        </label>
    );
}