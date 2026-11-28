// FRONTEND ONLY: layout for every group dashboard page. No backend calls.

import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches, useParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import { cn } from '../../../lib/utils';
import GroupHeader from './GroupHeader';

// One tab per page. `to` is added to /groups/:groupId.
const TABS = [
    { to: '', label: 'Overview' },
    { to: 'members', label: 'Members & hosts' },
    { to: 'units', label: 'Units' },
    { to: 'activities', label: 'Activities' },
    { to: 'announcements', label: 'Announcements' },
    { to: 'analytics', label: 'Analytics' },
    { to: 'settings', label: 'History & settings' },
];

// FRONTEND ONLY: placeholder group shown in the banner. Replace with the group from the backend.
const SAMPLE_GROUP = {
    name: 'ACLC Speech Center',
    visibility: 'Private',
    organization: 'ACLC College of Sta. Maria',
    memberCount: 28,
    primaryHost: 'Jane Cruz',
};

/**
 * Shared top of every group page: breadcrumb, banner and tab bar.
 * The selected page (GroupDashboard, MembersAndHosts, ...) renders in <Outlet />.
 * Each page sets its breadcrumb text with `handle: { crumb }` in the router.
 * A page can show a more exact one (e.g. "Units / BSIT 4-A") with
 * `useOutletContext().setPageCrumb(...)`.
 */
export default function GroupLayout() {
    const { groupId } = useParams();
    const { pathname } = useLocation();
    const routeCrumb = useMatches().at(-1)?.handle?.crumb;
    const [pageCrumb, setPageCrumb] = useState(null);
    const crumb = pageCrumb ?? routeCrumb;
    const base = `/groups/${groupId}`;

    // FRONTEND ONLY: every group shows the same sample data for now.
    const group = SAMPLE_GROUP;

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
                {TABS.map((tab) => (
                    <NavLink
                        key={tab.label}
                        to={tab.to ? `${base}/${tab.to}` : base}
                        // Overview only matches exactly; other tabs stay active on their sub-pages (Units → a Unit).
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
                <Outlet context={{ setPageCrumb }} />
            </div>
        </section>
    );
}