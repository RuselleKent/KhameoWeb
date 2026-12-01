// Home (/home): greeting, what's next, your numbers, your groups, scores, calendar and every upcoming activity.
// Data comes from home.api.js: getHome() for the dashboard and getUpcomingEvents() for the schedule.

import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import Panel from '../../groups/components/Panel';
import useLoad from '../../settings/useLoad';
import ActivitiesSection from '../components/ActivitiesSection';
import GroupShortcuts from '../components/GroupShortcuts';
import NextUpCard from '../components/NextUpCard';
import { HealthScore, PillarBars } from '../components/ScoreCards';
import StatTiles from '../components/StatTiles';
import UpcomingCalendar from '../components/UpcomingCalendar';
import { formatLongDate, greetingFor } from '../dates';
import { getHome, getUpcomingEvents } from '../home.api';

/** The signed-in landing page. Each part shows as soon as its data arrives. */
export default function HomePage() {
    const { user } = useAuth();
    const home = useLoad(getHome);
    const upcoming = useLoad(getUpcomingEvents);

    const now = new Date();
    const firstName = (user.display_name || user.name || '').split(' ')[0];
    const streak = home.data?.stats.streak_days;
    // If the schedule fails to load, show it empty instead of loading forever.
    const events = upcoming.data?.events ?? (upcoming.error ? [] : null);

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Home · Khameo</title>

            <p className="text-xs text-muted">{formatLongDate(now)}</p>
            <h1 className="mt-1 text-[32px] leading-tight text-ink">
                {greetingFor(now)}
                {firstName && `, ${firstName}`}
            </h1>
            <p className="mt-1 text-sm text-muted">
                {streak ? `You’re on a ${streak}-day streak. Keep going!` : 'Ready when you are.'}
            </p>

            {home.error ? (
                <Panel className="mt-6 py-10 text-center">
                    <p className="text-sm font-semibold text-ink">Couldn’t load your dashboard.</p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={home.reload}>
                        Try again
                    </Button>
                </Panel>
            ) : (
                <div className="mt-6 grid grid-cols-[1fr_300px] items-start gap-4">
                    <div className="min-w-0 space-y-4">
                        {home.data ? (
                            <>
                                <NextUpCard nextUp={home.data.next_up} />
                                <StatTiles stats={home.data.stats} />
                                <GroupShortcuts groups={home.data.groups} />
                            </>
                        ) : (
                            <Placeholder height="h-[460px]" />
                        )}
                    </div>

                    <aside className="space-y-4">
                        {home.data ? (
                            <>
                                <HealthScore health={home.data.health} />
                                <PillarBars pillars={home.data.pillars} />
                            </>
                        ) : (
                            <Placeholder height="h-[260px]" />
                        )}
                        {events ? <UpcomingCalendar events={events} /> : <Placeholder height="h-[200px]" />}
                    </aside>
                </div>
            )}

            <div className="mt-4">
                {events ? <ActivitiesSection upcoming={events} /> : <Placeholder height="h-[320px]" />}
            </div>
        </section>
    );
}

/** Grey box shown while a part of the page loads. */
function Placeholder({ height }) {
    return <div role="status" aria-label="Loading" className={`${height} animate-pulse rounded-card bg-divider/60`} />;
}