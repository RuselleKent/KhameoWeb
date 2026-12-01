// FRONTEND ONLY: no backend yet.
// SAMPLE_GROUPS is placeholder data so the screen can be built and reviewed.
// Replace it with the user's groups from the backend when the API is ready.
// /groups/join opens this page with the "Join a group" pop-up on top (an invite link can add ?code=).

import { useState } from 'react';
import { KeyRound, Plus, Search } from 'lucide-react';
import Alert from '../../../components/ui/Alert';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import GroupCard from '../components/GroupCard';
import GroupFilterTabs from '../components/GroupFilterTabs';
import JoinGroupModal from '../components/JoinGroupModal';

// Roles are per group. "Hosting" = Primary Host or Co-Host. "Joined" = Coach or Member.
const HOSTING_ROLES = ['Primary Host', 'Co-Host'];

// FRONTEND ONLY: placeholder groups.
const SAMPLE_GROUPS = [
    {
        id: 'aclc-speech-center',
        name: 'ACLC Speech Center',
        visibility: 'Private',
        role: 'Primary Host',
        memberCount: 28,
        summary: '3 join requests, 19 evaluations waiting',
        icon: 'school',
    },
    {
        id: 'open-mic-mondays',
        name: 'Open Mic Mondays',
        visibility: 'Public',
        role: 'Member',
        memberCount: 248,
        summary: 'Storytelling Night due Oct 30',
        icon: 'mic',
    },
    {
        id: 'aclc-debate-society',
        name: 'ACLC Debate Society',
        visibility: 'Private',
        role: 'Co-Host',
        memberCount: 36,
        summary: '2 join requests, Rebuttal Round opens Nov 3',
        icon: 'school',
    },
    {
        id: 'bulacan-speakers-guild',
        name: 'Bulacan Speakers Guild',
        visibility: 'Private',
        role: 'Coach',
        memberCount: 18,
        summary: '6 recordings waiting for your feedback',
        icon: 'default',
    },
    {
        id: 'aclc-communication-arts',
        name: 'ACLC Communication Arts',
        visibility: 'Private',
        role: 'Member',
        memberCount: 28,
        summary: 'Unit BSIT 4-A · Solution pitch due Oct 28',
        icon: 'school',
    },
    {
        id: 'sta-maria-open-mic',
        name: 'Sta. Maria Open Mic',
        visibility: 'Public',
        role: 'Primary Host',
        memberCount: 248,
        summary: '5 join requests, Impromptu Monday ready to publish',
        icon: 'mic',
    },
    {
        id: 'bulacan-open-mic',
        name: 'Bulacan Open Mic',
        visibility: 'Public',
        role: 'Co-Host',
        memberCount: 248,
        summary: '10 submissions ready, 1 Coach Question to publish',
        icon: 'mic',
    },
    {
        id: 'malolos-open-mic',
        name: 'Malolos Open Mic',
        visibility: 'Public',
        role: 'Coach',
        memberCount: 248,
        summary: '4 submissions need your feedback',
        icon: 'mic',
    },
];

/** True when the user is this group's Primary Host or a Co-Host. */
function isHosting(group) {
    return HOSTING_ROLES.includes(group.role);
}

/** True when the group passes the selected filter and the search text. */
function matches(group, filter, query) {
    const passesFilter =
        filter === 'all' || (filter === 'hosting' && isHosting(group)) || (filter === 'joined' && !isHosting(group));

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

    const isVerifiedHost = user.host_status === 'verified';
    const visibleGroups = SAMPLE_GROUPS.filter((group) => matches(group, filter, query));
    const counts = {
        all: SAMPLE_GROUPS.length,
        hosting: SAMPLE_GROUPS.filter(isHosting).length,
        joined: SAMPLE_GROUPS.filter((group) => !isHosting(group)).length,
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

            {visibleGroups.length > 0 ? (
                <div className="mt-6 grid grid-cols-2 gap-5">
                    {visibleGroups.map((group) => (
                        <GroupCard key={group.id} group={group} hosting={isHosting(group)} />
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