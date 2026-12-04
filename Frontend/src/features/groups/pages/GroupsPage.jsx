// Groups (/groups): every group you're in, from GET /api/groups (docs/api-groups.md).
// /groups/join opens this page with the "Join a group" pop-up on top (an invite link can add ?code=).

import { useState } from 'react';
import { KeyRound, Plus, Search } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import useLoad from '../../settings/useLoad';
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
 * Only verified Hosts see "Create group". `joining` (the /groups/join route) opens the join pop-up.
 */
export default function GroupsPage({ joining = false }) {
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

            <div className="flex items-center justify-between gap-4">
                <h1 className="text-[32px] leading-tight text-ink">Groups</h1>

                <div className="flex gap-2">
                    <Button to="/groups/join" variant="neutral">
                        <KeyRound aria-hidden="true" className="size-4" />
                        Join with code
                    </Button>

                    {isVerifiedHost && (
                        <Button to="/groups/new" variant="accent">
                            <Plus aria-hidden="true" className="size-4" />
                            Create group
                        </Button>
                    )}
                </div>
            </div>

            <div className="mt-6 flex gap-3">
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
                <div className="mt-6 grid grid-cols-2 gap-5">
                    {[1, 2].map((key) => (
                        <div
                            key={key}
                            role="status"
                            aria-label="Loading"
                            className="h-[300px] animate-pulse rounded-card bg-divider/60"
                        />
                    ))}
                </div>
            ) : groups.error ? (
                <div className="mt-6 rounded-card border border-divider bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">Couldn’t load your groups.</p>
                    <Button variant="secondary" size="sm" className="mt-4" onClick={groups.reload}>
                        Try again
                    </Button>
                </div>
            ) : all.length === 0 ? (
                <div className="mt-6 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">You’re not in any groups yet</p>
                    <p className="mt-1 text-sm text-muted">Ask a Host for an invite code, then use Join with code.</p>
                </div>
            ) : visibleGroups.length > 0 ? (
                <div className="mt-6 grid grid-cols-2 gap-5">
                    {visibleGroups.map((group) => (
                        <GroupCard key={group.id} group={group} hosting={group.hosting} />
                    ))}
                </div>
            ) : (
                <div className="mt-6 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">No groups found</p>
                    <p className="mt-1 text-sm text-muted">Try another name, or switch the filter back to All.</p>
                </div>
            )}

            <p className="mt-6 text-sm text-muted">
                Can’t find a group? Ask its Host for an invite code, then use Join with code.
            </p>

            <JoinGroupModal
                open={joining}
                onClose={() => navigate('/groups')}
                initialCode={searchParams.get('code') ?? ''}
            />
        </section>
    );
}