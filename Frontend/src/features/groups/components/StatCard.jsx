// FRONTEND ONLY: one number on a dashboard. No backend calls.

import { cn } from '../../../lib/utils';

/** <StatCard label="Members" value="28" note="3 Units" /> */
export default function StatCard({ label, value, note, highlight = false }) {
    return (
        <div
            className={cn(
                'rounded-card border p-4',
                highlight ? 'border-accent/30 bg-accent-soft' : 'border-divider bg-white',
            )}
        >
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 font-display text-2xl text-ink tabular-nums">{value}</p>
            {note && <p className="mt-1 text-xs text-muted">{note}</p>}
        </div>
    );
}