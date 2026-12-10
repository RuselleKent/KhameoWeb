// FRONTEND ONLY: no backend yet (data comes from rehearsal.api.js, which answers from sample data for now).
// Live Rehearsal (/rehearsal): your next session, other scheduled sessions, joining with a code, past sessions.

import { Plus } from 'lucide-react';
import Button from '../../../components/ui/Button';
import useLoad from '../../settings/useLoad';
import LoadState from '../../settings/components/LoadState';
import NextSessionCard from '../components/NextSessionCard';
import ScheduledSessions from '../components/ScheduledSessions';
import { HowItWorks, JoinCodeCard, PastSessionsCard } from '../components/SideCards';
import { getRehearsalHome } from '../rehearsal.api';

export default function RehearsalHome() {
    const { data, loading, error, reload } = useLoad(getRehearsalHome);

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Live Rehearsal · Khameo</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">Live Rehearsal</h1>
                    <p className="mt-1 text-sm text-muted">
                        Create a lobby, share the link or code, assign parts, and rehearse together.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button to="/rehearsal/join" variant="neutral" size="sm">
                        Join with code
                    </Button>
                    <Button to="/rehearsal/new/setup" size="sm">
                        <Plus aria-hidden="true" className="size-4" />
                        New session
                    </Button>
                </div>
            </header>

            <div className="mt-6">
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {data && (
                        <div className="space-y-4">
                            {data.next_up && <NextSessionCard session={data.next_up} />}
                            <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                                <ScheduledSessions sessions={data.scheduled} moreThisWeek={data.more_this_week} />
                                <aside className="space-y-4">
                                    <JoinCodeCard />
                                    <PastSessionsCard past={data.past} />
                                    <HowItWorks />
                                </aside>
                            </div>
                        </div>
                    )}
                </LoadState>
            </div>
        </section>
    );
}