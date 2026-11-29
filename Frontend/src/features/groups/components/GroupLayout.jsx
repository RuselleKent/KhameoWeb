// FRONTEND ONLY: layout for every group dashboard page. No backend calls.

import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import GroupHeader from './GroupHeader';

// One tab per page. `to` is added to /groups/:groupId.
// Each role gets its own tabs: a Host the full dashboard, a Member the group's activities and their own work.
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
    // A Co-Host can't open group settings, so there's no History & settings tab.
    cohost: [
        { to: '', label: 'Overview' },
        { to: 'members', label: 'Members' },
        { to: 'units', label: 'Units' },
        { to: 'activities', label: 'Activities' },
        { to: 'announcements', label: 'Announcements' },
        { to: 'analytics', label: 'Analytics' },
    ],
    member: [
        { to: '', label: 'Activities' },
        { to: 'feed', label: 'Feed' },
        { to: 'submissions', label: 'My submissions' },
    ],
    // A Member of a private group, who joined one Unit with its code.
    unitMember: [
        // "My progress" opens from the Overview, so Overview stays highlighted there.
        { to: '', label: 'Overview', alsoActiveOn: ['progress'] },
        { to: 'activities', label: 'Activities' },
        { to: 'leaderboard', label: 'Leaderboard' },
        { to: 'announcements', label: 'Announcements' },
    ],
    // The Primary Host of a public group: no Units; members take slots in activities instead.
    publicHost: [
        { to: '', label: 'Overview' },
        { to: 'activities', label: 'Activities' },
        { to: 'feed', label: 'Feed' },
        { to: 'members', label: 'Members' },
        { to: 'analytics', label: 'Analytics' },
        { to: 'settings', label: 'Settings' },
    ],
    // A Co-Host of a public group: helps run activities and slots; the Primary Host keeps members and settings.
    publicCohost: [
        { to: '', label: 'Overview' },
        { to: 'activities', label: 'Activities' },
        { to: 'feed', label: 'Feed' },
        { to: 'members', label: 'Members' },
    ],
    // A Coach of a public group: gives text feedback (no scores) on the activities they wrote.
    publicCoach: [
        { to: '', label: 'Feedback queue' },
        { to: 'activities', label: 'Activities' },
        { to: 'feed', label: 'Feed' },
        { to: 'members', label: 'Members' },
    ],
    // A Coach reviews submissions from their assigned Units.
    coach: [
        { to: '', label: 'Review queue' },
        { to: 'activities', label: 'Activities' },
        { to: 'members', label: 'Members' },
        { to: 'analytics', label: 'Class analytics' },
        { to: 'announcements', label: 'Announcements' },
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

    const tabs = TABS[group.role] ?? TABS.host;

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
                // Only the Primary Host keeps saved templates.
                showTemplates={group.role === 'host' && pathname.endsWith('/activities')}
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
                                isActive || isAlsoActive(tab, pathname, base)
                                    ? 'bg-brand text-white'
                                    : 'text-muted hover:text-ink',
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

/** True when a tab should look selected on another page too (`alsoActiveOn`, e.g. Overview on "My progress"). */
function isAlsoActive(tab, pathname, base) {
    return (tab.alsoActiveOn ?? []).some((path) => pathname.startsWith(`${base}/${path}`));
}

// FRONTEND ONLY: sample groups keyed by the id in the URL (same ids as GroupsPage and the Sidebar).
// `role` is the signed-in user's role in that group: 'host', 'cohost', 'coach', 'member' (public group),
// 'unitMember' (private group: a Member who joined one Unit with its code)
// 'publicHost' (public group: you are its Primary Host), 'publicCohost' (public group: you are a Co-Host)
// or 'publicCoach' (public group: you are its Coach).
// BACKEND: the group endpoint should return the same fields, with `role` worked out for the signed-in user.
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
    'aclc-debate-society': {
        name: 'ACLC Debate Society',
        kind: 'school',
        visibility: 'Private',
        organization: 'ACLC College of Sta. Maria',
        memberCount: 36,
        primaryHost: 'Carlo Mendoza',
        role: 'cohost',
    },
    'bulacan-speakers-guild': {
        name: 'Bulacan Speakers Guild',
        kind: 'community',
        visibility: 'Private',
        memberCount: 18,
        primaryHost: 'Andrea Lim',
        role: 'coach',
    },
    'aclc-communication-arts': {
        name: 'ACLC Communication Arts',
        kind: 'school',
        visibility: 'Private',
        organization: 'ACLC College of Sta. Maria',
        memberCount: 28,
        primaryHost: 'Jane Cruz',
        role: 'unitMember',
    },
    'sta-maria-open-mic': {
        name: 'Sta. Maria Open Mic',
        kind: 'community',
        visibility: 'Public',
        memberCount: 248,
        role: 'publicHost',
    },
    'bulacan-open-mic': {
        name: 'Bulacan Open Mic',
        kind: 'community',
        visibility: 'Public',
        memberCount: 248,
        primaryHost: 'Paolo Cruz',
        role: 'publicCohost',
    },
    'malolos-open-mic': {
        name: 'Malolos Open Mic',
        kind: 'community',
        visibility: 'Public',
        memberCount: 248,
        primaryHost: 'Paolo Cruz',
        role: 'publicCoach',
    },
};