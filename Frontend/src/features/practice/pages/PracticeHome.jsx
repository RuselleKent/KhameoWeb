// FRONTEND ONLY: no backend yet (data comes from practice.api.js, which answers from sample data for now).
// Solo Practice (/practice): continue a setup you left, your latest sessions, and the Template Library
// side panel (/practice/templates opens this page with the panel open).

import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import LatestSessions from '../components/LatestSessions';
import SetupDraftCard from '../components/SetupDraftCard';
import TemplateLibrary from '../components/TemplateLibrary';
import { discardDraft, getPracticeHome } from '../practice.api';

export default function PracticeHome({ templatesOpen = false }) {
    const navigate = useNavigate();
    const { data, setData, loading, error, reload } = useLoad(getPracticeHome);

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Solo Practice · Khameo</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">Solo Practice</h1>
                    <p className="mt-1 text-sm text-muted">Rehearse at your own pace, anytime.</p>
                </div>
                <div className="flex gap-2">
                    {/* FRONTEND ONLY: the setup isn't built yet; this opens a placeholder page. */}
                    <Button to="/practice/new/setup" size="sm">
                        <Plus aria-hidden="true" className="size-4" />
                        New session
                    </Button>
                    <Button to="/practice/templates" variant="neutral" size="sm">
                        Template Library
                    </Button>
                </div>
            </header>

            <div className="mt-6">
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {data && (
                        <div className="space-y-4">
                            {data.draft && (
                                <SetupDraftCard
                                    draft={data.draft}
                                    onDiscard={async () => {
                                        await discardDraft(data.draft.id);
                                        setData((current) => ({ ...current, draft: null }));
                                    }}
                                />
                            )}
                            <LatestSessions
                                sessions={data.sessions}
                                onChange={(sessions) => setData((current) => ({ ...current, sessions }))}
                            />
                        </div>
                    )}
                </LoadState>
            </div>

            <TemplateLibrary open={templatesOpen} onClose={() => navigate('/practice')} />
        </section>
    );
}