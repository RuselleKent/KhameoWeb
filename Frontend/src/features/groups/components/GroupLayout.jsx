// FRONTEND ONLY: layout for every group dashboard page. No backend calls.

import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import GroupHeader from './GroupHeader';

// One tab per page. `to` is added to /groups/:groupId.
// A Host sees the full dashboard; a Member sees the group's activities and their own work.
const TABS = {
    host: [
        { to: '', label: 'Overview' },
        { to: 'members', label: 'Members & hosts' },
        { to: 'units', label: 'Units' },
        { to: 'activities', label: 'Activities' },
        { to: 'announcements', label: 'Announcements' },
        { to: 'analytics', label: 'Analytics' },
        { to: 'settings', label: 'History & settings' },
    ],
    member: [
        { to: '', label: 'Activities' },
        { to: 'feed', label: 'Feed' },
        { to: 'submissions', label: 'My submissions' },
    ],
};

/**
 * Shared top of every group page: breadcrumb, banner and tab bar.
 * The selected page (GroupDashboard, MemberActivities, ...) renders in <Outlet />.
 * Pages get `{ group, setPageCrumb }` from `useOutletContext()`.
 * Each page sets its breadcrumb text with `handle: { crumb }` in the router,
 * or a more exact one (e.g. "Units / BSIT 4-A") with `setPageCrumb(...)`.
 */
export default function GroupLayout() {
    const { groupId } = useParams();
    const { pathname } = useLocation();
    const routeCrumb = useMatches().at(-1)?.handle?.crumb;
    const [pageCrumb, setPageCrumb] = useState(null);
    const crumb = pageCrumb ?? routeCrumb;
    const base = `/groups/${groupId}`;

    // FRONTEND ONLY: look the group up in the sample data. Replace with the group from the backend.
    const group = SAMPLE_GROUPS[groupId];

    if (!group) {
        return (
            <section className="mx-auto max-w-[560px] py-16 text-center">
                <title>Group not found · Khameo</title>
                <h1 className="text-[28px] leading-tight text-ink">Group not found</h1>
                <p className="mt-2 text-sm text-muted">This group doesn't exist or you're not in it.</p>
                <Button to="/groups" variant="secondary" className="mt-6">
                    Back to Groups
                </Button>
            </section>
        );
    }

    const tabs = TABS[group.role === 'member' ? 'member' : 'host'];

    return (
        <section>
            <title>{`${group.name} · Khameo`}</title>

            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
                <Link to="/groups" className="hover:text-ink">
                    Groups
                </Link>
                {' / '}
                <Link to={base} className="hover:text-ink">
                    {group.name}
                </Link>
                {crumb && (
                    <>
                        {' / '}
                        <span className="text-ink">{crumb}</span>
                    </>
                )}
            </nav>

            <GroupHeader
                group={group}
                newActivityTo={`${base}/activities/new`}
                showTemplates={pathname.endsWith('/activities')}
            />

            <nav aria-label="Group sections" className="mt-4 inline-flex gap-1 rounded-xl bg-divider/70 p-1">
                {tabs.map((tab) => (
                    <NavLink
                        key={tab.label}
                        to={tab.to ? `${base}/${tab.to}` : base}
                        // The first tab only matches exactly; other tabs stay active on their sub-pages (Units → a Unit).
                        end={!tab.to}
                        className={({ isActive }) =>
                            cn(
                                'grid h-9 place-items-center rounded-lg px-3 text-xs font-semibold transition-colors',
                                isActive ? 'bg-brand text-white' : 'text-muted hover:text-ink',
                            )
                        }
                    >
                        {tab.label}
                    </NavLink>
                ))}
            </nav>

            <div className="mt-4">
                <Outlet context={{ group, setPageCrumb }} />
            </div>
        </section>
    );
}

// FRONTEND ONLY: sample groups keyed by the id in the URL (same ids as GroupsPage and the Sidebar).
// `role` is the signed-in user's role in that group: 'host' or 'member'.
const SAMPLE_GROUPS = {
    'aclc-speech-center': {
        name: 'ACLC Speech Center',
        kind: 'school',
        visibility: 'Private',
        organization: 'ACLC College of Sta. Maria',
        memberCount: 28,
        primaryHost: 'Jane Cruz',
        role: 'host',
    },
    'open-mic-mondays': {
        name: 'Open Mic Mondays',
        kind: 'community',
        visibility: 'Public',
        memberCount: 248,
        primaryHost: 'Paolo Cruz',
        role: 'member',
    },
};