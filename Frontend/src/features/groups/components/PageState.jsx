// What a group page shows while its data loads, or when loading failed (with Try again).

import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import Panel from './Panel';

/**
 * <PageState loading={loading} error={error} onRetry={reload}>…the page…</PageState>
 * `label` names what failed to load ("the announcements"); `className` sets the skeleton's height.
 */
export default function PageState({ loading, error, onRetry, label = 'this page', className = 'h-[320px]', children }) {
    if (loading) {
        return <div role="status" aria-label="Loading" className={cn('animate-pulse rounded-card bg-divider/60', className)} />;
    }

    if (error) {
        const status = error.response?.status;
        return (
            <Panel className="py-10 text-center">
                <p className="text-sm font-semibold text-ink">
                    {status === 403
                        ? error.response?.data?.message ?? 'You can’t open this in this group.'
                        : status === 404
                          ? 'This wasn’t found. It may have been removed.'
                          : `Couldn’t load ${label}.`}
                </p>
                {!status || status >= 500 ? (
                    <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
                        Try again
                    </Button>
                ) : null}
            </Panel>
        );
    }

    return children;
}
