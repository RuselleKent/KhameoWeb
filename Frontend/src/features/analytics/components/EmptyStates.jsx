// FRONTEND ONLY: no backend yet. What Analytics shows instead of the dashboard: a new account with no
// sessions, or filters that match nothing.

import { List, Plus, RotateCcw } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { formatShortDay } from '../../home/dates';
import SourceIcon from '../../library/components/SourceIcon';
import { RANGES } from '../useAnalyticsParams';
import AnalyticsCard from './AnalyticsCard';

/** No sessions at all yet. */
export function FirstSessionEmpty() {
    return (
        <EmptyCard
            icon={<SourceIcon kind="solo" className="size-14 rounded-2xl" />}
            title="Your analytics start with your first session"
            body="Practice once and your score, pillars, pace and filler words appear here. Only sessions where you speak are counted."
        >
            <Button to="/practice" size="sm">
                <Plus aria-hidden="true" className="size-4" />
                Start a solo session
            </Button>
            <Button to="/rehearsal/join" variant="neutral" size="sm">
                <List aria-hidden="true" className="size-4" />
                Join a Real Time Rehearsal
            </Button>
        </EmptyCard>
    );
}

/**
 * Sessions exist, but none in this range and source.
 * `lastSession` is the newest one of that source outside the range (or null); `onChange` updates the filters.
 */
export function NoMatchEmpty({ filters, sources, lastSession, onChange }) {
    const range = RANGES.find((item) => item.id === filters.range);
    const source = sources.find((item) => item.id === filters.source);
    const what = source ? `${source.label} sessions` : 'sessions';
    const title = filters.range === 'all' ? `No ${what} yet` : `No ${what} in ${range.phrase}`;

    const last = lastSession
        ? `Your last ${lastSession.kind === 'group' ? 'submission' : 'session'} was ${lastSession.title} on ${formatShortDay(lastSession.started_at)} (${lastSession.score}). `
        : '';
    const tryNext = filters.range === 'all' ? 'Try another source.' : 'Try a longer range or another source.';

    // Widen the range first; with All time already on, show every source.
    const widen =
        filters.range === '7d'
            ? { label: 'Show last 30 days', changes: { range: '30d' } }
            : filters.range === '30d'
              ? { label: 'Show all time', changes: { range: 'all' } }
              : { label: 'Show all sources', changes: { source: 'all' } };
    const libraryUrl = source ? `/library?source=${encodeURIComponent(source.id)}` : '/library';

    return (
        <EmptyCard
            icon={<SourceIcon kind={source?.kind ?? 'solo'} logoUrl={source?.logo_url} className="size-14 rounded-2xl" />}
            title={title}
            body={`${last}${tryNext}`}
        >
            <Button size="sm" onClick={() => onChange(widen.changes)}>
                <RotateCcw aria-hidden="true" className="size-4" />
                {widen.label}
            </Button>
            <Button to={libraryUrl} variant="neutral" size="sm">
                <List aria-hidden="true" className="size-4" />
                Open in Library
            </Button>
        </EmptyCard>
    );
}

function EmptyCard({ icon, title, body, children }) {
    return (
        <AnalyticsCard className="flex flex-col items-center gap-3.5 px-6 py-12 text-center">
            {icon}
            <h2 className="text-2xl leading-tight text-ink">{title}</h2>
            <p className="max-w-[760px] text-sm text-muted">{body}</p>
            <div className="flex flex-wrap justify-center gap-2.5">{children}</div>
        </AnalyticsCard>
    );
}
