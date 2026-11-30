// What a Settings page shows while its data loads, or when loading failed.

import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';

/**
 * Renders a loading or error panel, or `children` once the data is there.
 * <LoadState loading={loading} error={error} onRetry={reload}>…page…</LoadState>
 */
export default function LoadState({ loading, error, onRetry, children }) {
    if (loading) {
        return (
            <Panel>
                <p className="py-10 text-center text-sm text-muted" role="status">
                    Loading…
                </p>
            </Panel>
        );
    }

    if (error) {
        return (
            <Panel>
                <div className="py-10 text-center">
                    <p className="text-sm font-semibold text-ink">Couldn’t load this section.</p>
                    <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
                        Try again
                    </Button>
                </div>
            </Panel>
        );
    }

    return children;
}