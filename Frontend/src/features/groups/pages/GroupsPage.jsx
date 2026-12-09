// Groups (/groups): every group you're in, from GET /api/groups (docs/api-groups.md).
// /groups/explore shows the Explore tab: public groups you can ask to join (section 9).
// /groups/join opens this page with the "Join a group" pop-up on top (an invite link can add ?code=).

import { useState } from 'react';
import { KeyRound, Plus, Search } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import { cn } from '../../../lib/utils';
import useLoad from '../../settings/useLoad';
import ExploreGroups, { CARD_GRID } from '../components/ExploreGroups';
import GroupCard from '../components/GroupCard';
import GroupFilterTabs from '../components/GroupFilterTabs';
import JoinGroupModal from '../components/JoinGroupModal';
import { getMyGroups } from '../groups.api';

/** True when the group passes the selected filter and the search text. */
function matches(group, filter, query) {
    const passesFilter =
        filter === 'all' || (filter === 'hosting' && group.hosting) || (filter === 'joined' && !group.hosting);

    return passesFilter && group.name.toLowerCase().includes(query.trim().toLowerCase());
}

/**
 * Groups list: search, All / Hosting / Joined filter, and one card per group.
 * Anyone can create a public group; private groups need a verified Host (checked on the Basics step). `joining` (the /groups/join route) opens the join pop-up.
 * `exploring` (the /groups/explore route) shows the Explore tab instead of your groups.
 */
export default function GroupsPage({ joining = false, exploring = false }) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');

    const groups = useLoad(getMyGroups);

    const isVerifiedHost = user.host_status === 'verified';
    const all = groups.data ?? [];
    const visibleGroups = all.filter((group) => matches(group, filter, query));
    const counts = {
        all: all.length,
        hosting: all.filter((group) => group.hosting).length,
        joined: all.filter((group) => !group.hosting).length,
    };

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Groups · Khameo</title>

            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-[32px] leading-tight text-ink">Groups</h1>

                <div className="flex gap-2">
                    <Button to="/groups/join" variant="neutral">
                        <KeyRound aria-hidden="true" className="size-4" />
                        Join with code
                    </Button>

                    <Button to="/groups/new" variant="accent">
                        <Plus aria-hidden="true" className="size-4" />
                        Create group
                    </Button>
                </div>
            </div>

            <nav aria-label="Groups" className="mt-5 flex gap-6 border-b border-divider">
                <TabLink to="/groups" active={!exploring}>
                    My groups
                </TabLink>
                <TabLink to="/groups/explore" active={exploring}>
                    Explore
                </TabLink>
            </nav>

            {exploring ? (
                <div className="mt-5">
                    <p className="mb-4 text-sm text-muted">
                        Public groups you can ask to join. The group’s Primary Host approves every request.
                    </p>
                    <ExploreGroups />
                </div>
            ) : (
                <MyGroups
                    groups={groups}
                    all={all}
                    visibleGroups={visibleGroups}
                    counts={counts}
                    query={query}
                    setQuery={setQuery}
                    filter={filter}
                    setFilter={setFilter}
                    isVerifiedHost={isVerifiedHost}
                />
            )}

            <JoinGroupModal
                open={joining}
                onClose={() => navigate('/groups')}
                initialCode={searchParams.get('code') ?? ''}
            />
        </section>
    );
}

/** One tab under the page title. /groups/join counts as My groups, so `active` comes from the page. */
function TabLink({ to, active, children }) {
    return (
        <Link
            to={to}
            aria-current={active ? 'page' : undefined}
            className={cn(
                '-mb-px border-b-2 pb-2.5 text-sm transition-colors',
                active ? 'border-accent font-semibold text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
        >
            {children}
        </Link>
    );
}

/** The "My groups" tab: search, All / Hosting / Joined filter, and four compact cards per row on desktop. */
function MyGroups({ groups, all, visibleGroups, counts, query, setQuery, filter, setFilter, isVerifiedHost }) {
    return (
        <>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <label className="relative flex-1">
                    <span className="sr-only">Search your groups</span>
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
                    />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search your groups"
                        className="h-12 w-full rounded-xl border border-divider bg-white pr-4 pl-11 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                    />
                </label>

                <GroupFilterTabs value={filter} onChange={setFilter} counts={counts} />
            </div>

            {isVerifiedHost && (
                <Alert variant="success" title="Your Host account is verified" className="mt-4">
                    You can create groups and become their Primary Host.
                </Alert>
            )}

            {groups.loading ? (
                <div className={cn('mt-5', CARD_GRID)}>
                    {[1, 2, 3, 4].map((key) => (
                        <div
                            key={key}
                            role="status"
                            aria-label="Loading"
                            className="h-[230px] animate-pulse rounded-card bg-divider/60"
                        />
                    ))}
                </div>
            ) : groups.error ? (
                <div className="mt-5 rounded-card border border-divider bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">Couldn’t load your groups.</p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={groups.reload}>
                        Try again
                    </Button>
                </div>
            ) : all.length === 0 ? (
                <div className="mt-5 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">You’re not in any groups yet</p>
                    <p className="mt-1 text-sm text-muted">
                        Find a public group in Explore, or ask a Host for an invite code.
                    </p>
                    <Button to="/groups/explore" variant="accent" size="sm" className="mt-4">
                        Explore groups
                    </Button>
                </div>
            ) : visibleGroups.length > 0 ? (
                <div className={cn('mt-5', CARD_GRID)}>
                    {visibleGroups.map((group) => (
                        <GroupCard key={group.id} group={group} hosting={group.hosting} />
                    ))}
                </div>
            ) : (
                <div className="mt-5 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">No groups found</p>
                    <p className="mt-1 text-sm text-muted">Try another name, or switch the filter back to All.</p>
                </div>
            )}

            <p className="mt-6 text-sm text-muted">
                Can’t find a group? Browse public groups in Explore, or ask its Host for an invite code.
            </p>
        </>
    );
}
