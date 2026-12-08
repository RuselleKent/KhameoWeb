// FRONTEND ONLY: no backend yet. What a Library view shows before its first answer, or when loading failed.

import Button from '../../../components/ui/Button';

/** Grey box while the first answer loads. */
export function LoadingBox({ height = 'h-[420px]' }) {
    return <div role="status" aria-label="Loading" className={`${height} animate-pulse rounded-card bg-divider/60`} />;
}

/** Message with a "Try again" button. Analytics passes its own `title`. */
export function LoadError({ onRetry, title = 'Couldn’t load your sessions.' }) {
    return (
        <div className="rounded-card border border-divider bg-white py-12 text-center">
            <p className="text-sm font-semibold text-ink">{title}</p>
            <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
                Try again
            </Button>
        </div>
    );
}

/** Shown when the filters match nothing. */
export function NoSessions() {
    return (
        <div className="rounded-card border border-divider bg-white py-12 text-center">
            <p className="text-sm font-semibold text-ink">No sessions found.</p>
            <p className="mt-1 text-sm text-muted">Try another filter, or clear your search.</p>
        </div>
    );
}