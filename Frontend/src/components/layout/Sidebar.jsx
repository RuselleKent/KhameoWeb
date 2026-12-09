// The app's left navigation. Your groups come from getMyGroups() (docs/api-groups.md).
// Your profile and notifications are in the TopBar, floating at the top right of the page.

import { Link, NavLink, useLocation } from 'react-router-dom';
import {
    AudioLines,
    ChartNoAxesColumn,
    ChevronDown,
    House,
    LibraryBig,
    Mic,
    Settings,
    Users,
} from 'lucide-react';
import Logo from './Logo';
import { getMyGroups } from '../../features/groups/groups.api';
import useLoad from '../../features/settings/useLoad';
import { cn } from '../../lib/utils';

// Most groups listed under "Groups" in the sidebar.
const MAX_SIDEBAR_GROUPS = 3;

const NAV_ITEMS = [
    { to: '/home', label: 'Home', icon: House },
    { to: '/practice', label: 'Solo Practice', icon: Mic },
    { to: '/library', label: 'Library', icon: LibraryBig },
    { to: '/groups', label: 'Groups', icon: Users, hasGroupList: true },
    { to: '/rehearsal', label: 'Real Time Rehearsal', icon: AudioLines },
    { to: '/analytics', label: 'Analytics', icon: ChartNoAxesColumn },
    { to: '/settings', label: 'Settings', icon: Settings },
];

/**
 * Left navigation for the signed-in app.
 * The joined groups (max 3) only show under "Groups" while the user is on
 * a Groups page. On every other page that list is hidden.
 */
export default function Sidebar() {
    const { pathname } = useLocation();
    const inGroups = pathname === '/groups' || pathname.startsWith('/groups/');

    return (
        <aside className="fixed inset-y-0 left-0 z-30 flex w-[240px] flex-col bg-sidebar text-white">
            <Link to="/home" className="px-5 pt-6 pb-7">
                <Logo light />
            </Link>

            <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-6">
                <ul className="flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => (
                        <li key={item.to}>
                            <SidebarLink item={item} open={inGroups} />
                            {item.hasGroupList && inGroups && <GroupList />}
                        </li>
                    ))}
                </ul>
            </nav>
        </aside>
    );
}

/** One main link. Active: teal background with a curved orange edge on the left (a border, so it follows the corners). */
function SidebarLink({ item, open }) {
    const Icon = item.icon;

    return (
        <NavLink
            to={item.to}
            className={({ isActive }) =>
                cn(
                    'flex h-12 items-center gap-3 rounded-[14px] border-l-4 px-3 text-[15px] transition-colors',
                    isActive
                        ? 'border-accent bg-sidebar-active font-medium text-white'
                        : 'border-transparent text-white/75 hover:bg-white/5 hover:text-white',
                )
            }
        >
            {({ isActive }) => (
                <>
                    <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={cn('size-5 shrink-0', isActive && 'text-sidebar-icon')}
                    />
                    <span className="truncate">{item.label}</span>

                    {item.hasGroupList && (
                        <ChevronDown
                            aria-hidden="true"
                            className={cn('ml-auto size-4 shrink-0 transition-transform', !open && '-rotate-90')}
                        />
                    )}
                </>
            )}
        </NavLink>
    );
}

/** The user's groups, most recently joined first, shown under "Groups" (max 3). */
function GroupList() {
    const { data } = useLoad(getMyGroups);
    const all = data ?? [];
    const groups = all.slice(0, MAX_SIDEBAR_GROUPS);
    const hasMore = all.length > MAX_SIDEBAR_GROUPS;

    return (
        <ul aria-label="Your groups" className="my-1 flex flex-col gap-0.5">
            {groups.map((group) => (
                <li key={group.id}>
                    <NavLink
                        to={`/groups/${group.id}`}
                        title={group.name}
                        className={({ isActive }) =>
                            cn(
                                'block truncate rounded-lg py-1.5 pr-3 pl-12 text-[13px] transition-colors',
                                isActive ? 'font-semibold text-white' : 'text-white/65 hover:text-white',
                            )
                        }
                    >
                        {group.name}
                    </NavLink>
                </li>
            ))}

            {hasMore && (
                <li>
                    <Link to="/groups" className="block py-1.5 pl-12 text-xs text-white/60 hover:text-white">
                        See all groups
                    </Link>
                </li>
            )}
        </ul>
    );
}
