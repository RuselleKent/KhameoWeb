// FRONTEND ONLY: placeholder for pages that aren't built yet. No backend calls.

import Button from '../ui/Button';

/**
 * Keeps sidebar links from opening the error page until their screens exist.
 *
 * <ComingSoonPage title="Library" />
 */
export default function ComingSoonPage({ title }) {
    return (
        <section className="mx-auto max-w-[560px] py-16 text-center">
            <title>{`${title} · Khameo`}</title>
            <h1 className="text-[28px] leading-tight text-ink">{title}</h1>
            <p className="mt-2 text-sm text-muted">This page is still being built.</p>
            <Button to="/groups" variant="secondary" className="mt-6">
                Back to Groups
            </Button>
        </section>
    );
}