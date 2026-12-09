// FRONTEND ONLY: no backend yet. "Average by source": average score per source, with a bar out of 100.

import { cn } from '../../../lib/utils';
import SourceIcon from '../../library/components/SourceIcon';
import { scoreColor } from '../../library/sessions';
import AnalyticsCard, { CardNote, CardTitle } from './AnalyticsCard';

const BAR_COLORS = { solo: 'bg-brand', live: 'bg-accent', group: 'bg-brand-dark' };

/** `sources` comes from getAnalytics(); `selected` is the source filter ('all' shows every source). */
export default function SourceAverages({ sources, selected }) {
    const shown = sources.filter((source) => source.count > 0 && (selected === 'all' || source.id === selected));

    return (
        <AnalyticsCard className="flex flex-col gap-3">
            <CardTitle>Average by source</CardTitle>
            <CardNote>Only sources where you spoke.</CardNote>
            <ul className="flex flex-col gap-3">
                {shown.map((source) => (
                    <li key={source.id} className="flex items-center gap-3">
                        <SourceIcon kind={source.kind} logoUrl={source.logo_url} className="size-8 rounded-[9px]" />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <p className="flex justify-between gap-3 text-sm font-semibold">
                                <span className="truncate text-ink">{source.label}</span>
                                <span className={scoreColor(source.average)}>{source.average}</span>
                            </p>
                            <span
                                role="meter"
                                aria-label={`${source.label} average`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={source.average}
                                className="h-1.5 overflow-hidden rounded-full bg-divider/70"
                            >
                                <span
                                    className={cn('block h-full rounded-full', BAR_COLORS[source.kind])}
                                    style={{ width: `${source.average}%` }}
                                />
                            </span>
                            <p className="text-[11.5px] text-muted/70">{noteFor(source)}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </AnalyticsCard>
    );
}

/** "11 sessions · 16 attempts", "4 sessions · your part only", "3 submissions · host sets attempts". */
function noteFor(source) {
    const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
    if (source.kind === 'live') return `${plural(source.count, 'session')} · your part only`;
    if (source.kind === 'group') return `${plural(source.count, 'submission')} · host sets attempts`;
    return `${plural(source.count, 'session')} · ${plural(source.attempts, 'attempt')}`;
}
