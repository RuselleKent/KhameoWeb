// FRONTEND ONLY: no backend yet. Time range switch and source chips at the top of Analytics.

import { cn } from '../../../lib/utils';
import SourceIcon from '../../library/components/SourceIcon';
import { RANGES } from '../useAnalyticsParams';

/**
 * `sources` comes from getAnalytics(); `filters` and `onChange` from useAnalyticsParams.
 * `showCounts` is off for a new account, whose chips would all say 0.
 */
export default function AnalyticsFilters({ sources, showCounts, filters, onChange }) {
    const total = sources.reduce((sum, source) => sum + source.count, 0);

    return (
        <div className="flex flex-wrap items-center gap-2.5">
            <div role="group" aria-label="Time range" className="flex gap-1 rounded-xl bg-divider/70 p-1">
                {RANGES.map((range) => {
                    const selected = filters.range === range.id;
                    return (
                        <button
                            key={range.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChange({ range: range.id })}
                            className={cn(
                                'rounded-[9px] px-3 py-[7px] text-[13px] whitespace-nowrap transition-colors',
                                selected
                                    ? 'bg-white font-semibold text-ink shadow-[0_4px_12px_rgba(18,31,28,0.05)]'
                                    : 'font-medium text-muted hover:text-ink',
                            )}
                        >
                            {range.label}
                        </button>
                    );
                })}
            </div>

            <span aria-hidden="true" className="h-7 w-px bg-divider" />

            <div role="group" aria-label="Source" className="flex flex-wrap items-center gap-2.5">
                <SourceChip
                    selected={filters.source === 'all'}
                    count={showCounts ? total : 0}
                    onClick={() => onChange({ source: 'all' })}
                >
                    All sources
                </SourceChip>
                {sources.map((source) => (
                    <SourceChip
                        key={source.id}
                        selected={filters.source === source.id}
                        count={showCounts ? source.count : 0}
                        icon={<SourceIcon kind={source.kind} logoUrl={source.logo_url} className="size-6 rounded-[7px]" />}
                        onClick={() => onChange({ source: source.id })}
                    >
                        {source.kind === 'solo' ? 'Solo' : source.label}
                    </SourceChip>
                ))}
            </div>
        </div>
    );
}

/** Pill with an optional source icon in front and the session count after the name (hidden when 0). */
function SourceChip({ selected, icon, count, onClick, children }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={cn(
                'flex items-center gap-2 rounded-full border py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors',
                icon ? 'pr-3 pl-1.5' : 'px-3',
                selected ? 'border-ink bg-ink text-white' : 'border-divider bg-white text-ink hover:bg-canvas',
            )}
        >
            {icon}
            {children}
            {count > 0 && (
                <span className={cn('text-xs font-medium tabular-nums', selected ? 'text-white/75' : 'text-muted/70')}>
                    {count}
                </span>
            )}
        </button>
    );
}
