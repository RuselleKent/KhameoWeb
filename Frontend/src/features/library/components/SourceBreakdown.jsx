// FRONTEND ONLY: no backend yet. Right column "By source": sessions and average score per source.

import Panel from '../../groups/components/Panel';
import { scoreColor } from '../sessions';
import SourceIcon from './SourceIcon';

/** `sources` comes from getLibrary(). */
export default function SourceBreakdown({ sources }) {
    return (
        <Panel title="By source">
            <ul className="mt-3 space-y-3">
                {sources.map((source) => (
                    <li key={source.id} className="flex items-center gap-3">
                        <SourceIcon kind={source.kind} logoUrl={source.logo_url} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-ink">{source.label}</p>
                            <p className="text-[11px] text-muted">
                                {source.count} {source.count === 1 ? 'session' : 'sessions'} · {source.note}
                            </p>
                        </div>
                        <span className={`text-sm font-semibold ${scoreColor(source.average)}`}>
                            {source.count ? source.average : '—'}
                        </span>
                    </li>
                ))}
            </ul>
            <p className="mt-4 text-[11px] text-muted">Groups where you coach or host are left out on purpose.</p>
        </Panel>
    );
}