// FRONTEND ONLY: no backend yet (templates come from getTemplates in rehearsal.api.js, sample data for now).
// New rehearsal (/rehearsal/new): start from scratch or from a template.
// The setup steps aren't built yet: both open a placeholder (/rehearsal/new/setup).

import { useRef } from 'react';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import { getTemplates } from '../rehearsal.api';

export default function NewRehearsal() {
    const { data, loading, error, reload } = useLoad(getTemplates);
    const templatesRef = useRef(null);

    function showTemplates() {
        templatesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        templatesRef.current?.querySelector('a')?.focus({ preventScroll: true });
    }

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>New rehearsal · Khameo</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">New rehearsal</h1>
                    <p className="text-xs text-muted">Live Rehearsal</p>
                </div>
                <Button to="/rehearsal" variant="secondary" size="sm">
                    Cancel
                </Button>
            </header>

            <div className="mt-5 grid max-w-[800px] grid-cols-2 gap-4">
                <Panel title="Start from scratch">
                    <p className="mt-1 text-xs text-muted">
                        Set the title, time, audience, criteria, and delivery method step by step.
                    </p>
                    <Button to="/rehearsal/new/setup" size="sm" className="mt-4">
                        Start from scratch
                    </Button>
                </Panel>
                <Panel title="Use a template">
                    <p className="mt-1 text-xs text-muted">
                        Begin with a ready-made setup, then check it on the review screen.
                    </p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={showTemplates}>
                        Browse templates
                    </Button>
                </Panel>
            </div>

            <div ref={templatesRef} className="mt-4">
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {data && (
                        <Panel title="Templates">
                            <ul className="mt-3 grid grid-cols-4 gap-3">
                                {data.templates.map((template) => (
                                    <li key={template.id} className="rounded-xl border border-divider p-3">
                                        <h3 className="text-sm font-semibold text-ink">{template.title}</h3>
                                        <p className="text-xs text-muted">{template.detail}</p>
                                        <Button
                                            to={`/rehearsal/new/setup?template=${template.id}`}
                                            variant="neutral"
                                            size="sm"
                                            className="mt-3"
                                        >
                                            Use template
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    )}
                </LoadState>
            </div>
        </section>
    );
}