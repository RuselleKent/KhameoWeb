// FRONTEND ONLY: no backend yet (data comes from library.api.js, which answers from sample data for now).
// Library (/library): every session where you were the speaker, as Cards, List, Week or Month.
// The view, filters and page are kept in the address by useLibraryParams.

import { useCallback, useState } from 'react';
import { Archive, ChevronRight, Info, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { addDays, addMonths } from '../../home/dates';
import useLoad from '../../settings/useLoad';
import CardsView from '../components/CardsView';
import LibraryFilters from '../components/LibraryFilters';
import LibraryStats from '../components/LibraryStats';
import ListView from '../components/ListView';
import { LoadError, LoadingBox } from '../components/LoadProblem';
import MonthView from '../components/MonthView';
import ScoreTrend from '../components/ScoreTrend';
import SourceBreakdown from '../components/SourceBreakdown';
import ViewSwitch from '../components/ViewSwitch';
import WeekView from '../components/WeekView';
import { archiveSession, getLibrary } from '../library.api';
import useLibraryParams from '../useLibraryParams';

export default function LibraryPage() {
    const library = useLoad(getLibrary);
    const { view, filters, page, perPage, update } = useLibraryParams();
    // The day the Week and Month views are showing. Arrows move it; "Today" brings it back.
    const [anchor, setAnchor] = useState(() => new Date());
    // Goes up after an archive, so the open view loads again.
    const [version, setVersion] = useState(0);
    const [archiveFailed, setArchiveFailed] = useState(false);

    const { reload: reloadLibrary } = library;
    const archive = useCallback(
        async (session) => {
            setArchiveFailed(false);
            try {
                await archiveSession(session.id);
                setVersion((count) => count + 1);
                reloadLibrary();
            } catch {
                setArchiveFailed(true);
            }
        },
        [reloadLibrary],
    );

    function move(direction) {
        setAnchor((current) => (view === 'week' ? addDays(current, 7 * direction) : addMonths(current, direction)));
    }

    const rangeProps = { anchor, filters, version, onMove: move, onToday: () => setAnchor(new Date()) };

    return (
        <section className="mx-auto max-w-[1240px]">
            <title>Library · Khameo</title>

            <header className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">Library</h1>
                    <p className="mt-1 text-sm text-muted">
                        Every session where you were the speaker: solo practice, live rehearsals, and your group
                        submissions.
                    </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <ViewSwitch value={view} onChange={(next) => update({ view: next })} />
                    <ArchiveLink count={library.data?.archived_count ?? 0} />
                    <Button to="/practice" size="sm">
                        <Plus aria-hidden="true" className="size-4" />
                        Start practice
                    </Button>
                </div>
            </header>

            <p className="mt-5 flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-2.5 text-xs text-brand-dark">
                <Info aria-hidden="true" className="size-4 shrink-0" />
                <span className="flex-1">
                    Only sessions you spoke in are kept here. Reviews you give as a coach, host or co-host are in Groups
                    → Review queue.
                </span>
                <Link to="/groups" className="flex items-center gap-0.5 font-semibold hover:underline">
                    Open Groups
                    <ChevronRight aria-hidden="true" className="size-3.5" />
                </Link>
            </p>

            {archiveFailed && (
                <p role="alert" className="mt-3 rounded-xl bg-[#FBE4E2] px-4 py-2.5 text-xs text-danger">
                    Couldn’t archive that session. Try again.
                </p>
            )}

            {library.error && !library.data ? (
                <div className="mt-5">
                    <LoadError onRetry={library.reload} />
                </div>
            ) : !library.data ? (
                <div className="mt-5 space-y-4">
                    <LoadingBox height="h-[104px]" />
                    <LoadingBox />
                </div>
            ) : (
                <>
                    <div className="mt-5">
                        <LibraryStats stats={library.data.stats} />
                    </div>

                    <div className="mt-5 grid grid-cols-[1fr_300px] items-start gap-4">
                        <div className="min-w-0 space-y-3">
                            <LibraryFilters
                                sources={library.data.sources}
                                total={library.data.stats.sessions}
                                filters={filters}
                                onChange={update}
                                showSort={view === 'cards' || view === 'list'}
                            />

                            {view === 'cards' && <CardsView filters={filters} version={version} onArchive={archive} />}
                            {view === 'list' && (
                                <ListView
                                    filters={filters}
                                    page={page}
                                    perPage={perPage}
                                    version={version}
                                    onChange={update}
                                    onArchive={archive}
                                />
                            )}
                            {view === 'week' && <WeekView {...rangeProps} />}
                            {view === 'month' && <MonthView {...rangeProps} sources={library.data.sources} />}
                        </div>

                        <aside className="space-y-4">
                            <ScoreTrend trend={library.data.trend} />
                            <SourceBreakdown sources={library.data.sources} />
                        </aside>
                    </div>
                </>
            )}
        </section>
    );
}

/** Box icon with the number of archived sessions; opens the archive. */
function ArchiveLink({ count }) {
    return (
        <Link
            to="/library/archived"
            aria-label={`Archived sessions (${count})`}
            title="Archived sessions"
            className="relative grid size-9 place-items-center rounded-xl border border-divider bg-white text-ink hover:bg-canvas"
        >
            <Archive aria-hidden="true" className="size-4" />
            {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-accent text-[9px] font-semibold text-white">
                    {count}
                </span>
            )}
        </Link>
    );
}