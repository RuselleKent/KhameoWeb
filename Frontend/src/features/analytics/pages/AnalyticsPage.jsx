// FRONTEND ONLY: no backend yet (data comes from analytics.api.js, which answers from sample data for now).
// Analytics (/analytics): your own progress from the sessions in your Library, filtered by time range and
// source. The filters live in the address (useAnalyticsParams). Figma: "9. Analytics · Web (personal only)".

import { List, Plus } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import { LoadError, LoadingBox } from '../../library/components/LoadProblem';
import useKeyedLoad from '../../library/useKeyedLoad';
import { getAnalytics } from '../analytics.api';
import AnalyticsFilters from '../components/AnalyticsFilters';
import AnalyticsStats from '../components/AnalyticsStats';
import { FirstSessionEmpty, NoMatchEmpty } from '../components/EmptyStates';
import FillerWords from '../components/FillerWords';
import PillarScores from '../components/PillarScores';
import ScoreChart from '../components/ScoreChart';
import { FocusNext, MostImproved, PersonalBests, WeeklyMinutes } from '../components/SideCards';
import SourceAverages from '../components/SourceAverages';
import SpeakingPace from '../components/SpeakingPace';
import useAnalyticsParams from '../useAnalyticsParams';

export default function AnalyticsPage() {
    const { filters, update } = useAnalyticsParams();
    // A new range or source loads again; the last answer stays on screen (dimmed) until the new one arrives.
    const { data, error, loading, reload } = useKeyedLoad(`${filters.range}|${filters.source}`, () =>
        getAnalytics(filters),
    );

    return (
        <section className="mx-auto max-w-[1600px]">
            <title>Analytics · Khameo</title>

            <header className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1">
                    <h1 className="text-[34px] leading-tight text-ink">Analytics</h1>
                    <p className="mt-1.5 text-[15px] text-muted">
                        Your own progress, built from the sessions in your Library. Group results you review as a
                        coach or host are in Groups.
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                    <Button to="/library" variant="neutral" size="sm">
                        <List aria-hidden="true" className="size-4" />
                        Open Library
                    </Button>
                    <Button to="/practice" size="sm">
                        <Plus aria-hidden="true" className="size-4" />
                        Start practice
                    </Button>
                </div>
            </header>

            {error && !data ? (
                <div className="mt-6">
                    <LoadError title="Couldn’t load your analytics." onRetry={reload} />
                </div>
            ) : !data ? (
                <LoadingDashboard />
            ) : (
                <>
                    <div className="mt-6">
                        <AnalyticsFilters
                            sources={data.sources}
                            showCounts={data.has_sessions}
                            filters={filters}
                            onChange={update}
                        />
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="mt-4 flex items-center gap-3 rounded-xl bg-[#FBE4E2] px-4 py-2.5 text-xs text-danger"
                        >
                            Couldn’t update your analytics for these filters.
                            <button type="button" onClick={reload} className="font-semibold underline">
                                Try again
                            </button>
                        </p>
                    )}

                    <div aria-busy={loading} className={cn('mt-6 transition-opacity', loading && 'opacity-60')}>
                        {!data.has_sessions ? (
                            <FirstSessionEmpty />
                        ) : data.stats.sessions === 0 ? (
                            <NoMatchEmpty
                                filters={filters}
                                sources={data.sources}
                                lastSession={data.last_session}
                                onChange={update}
                            />
                        ) : (
                            <Dashboard data={data} source={filters.source} />
                        )}
                    </div>
                </>
            )}
        </section>
    );
}

/**
 * Numbers, then two columns: the chart and four cards on the left, the right rail beside them on wide
 * screens (under them, two by two, on narrower ones). The left column's cards pair up once it is wide enough.
 */
function Dashboard({ data, source }) {
    return (
        <div className="space-y-6">
            <AnalyticsStats stats={data.stats} />

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
                <div className="@container min-w-0 space-y-[18px]">
                    <ScoreChart scores={data.scores} />
                    <div className="grid items-start gap-[18px] @2xl:grid-cols-2">
                        <SourceAverages sources={data.sources} selected={source} />
                        <PillarScores pillars={data.pillars} />
                    </div>
                    <div className="grid items-start gap-[18px] @2xl:grid-cols-2">
                        <FillerWords fillers={data.fillers} />
                        <SpeakingPace pace={data.pace} />
                    </div>
                </div>

                <aside className="grid content-start items-start gap-[18px] lg:grid-cols-2 xl:grid-cols-1">
                    {data.focus_next && <FocusNext focus={data.focus_next} />}
                    <MostImproved session={data.most_improved} />
                    <WeeklyMinutes weeks={data.weekly_minutes} />
                    <PersonalBests bests={data.personal_bests} />
                </aside>
            </div>
        </div>
    );
}

/** Grey boxes in the dashboard's shape while the first answer loads. */
function LoadingDashboard() {
    return (
        <div className="mt-6 space-y-6">
            <LoadingBox height="h-10" />
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {[0, 1, 2, 3].map((tile) => (
                    <LoadingBox key={tile} height="h-[109px]" />
                ))}
            </div>
            <LoadingBox height="h-[405px]" />
        </div>
    );
}
