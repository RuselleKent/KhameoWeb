// FRONTEND ONLY: no backend yet.
// The links work, but the joined groups and the notification count are
// placeholder values. Replace them with data from the backend later.

import { Link, NavLink, useLocation } from 'react-router-dom';
import {
    AudioLines,
    Bell,
    ChartNoAxesColumn,
    ChevronDown,
    House,
    LibraryBig,
    Mic,
    Settings,
    Users,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/utils';

// Most groups listed under "Groups" in the sidebar.
const MAX_SIDEBAR_GROUPS = 3;

// FRONTEND ONLY: placeholder groups the user has joined, most recent first.
const JOINED_GROUPS = [
    { id: 'aclc-speech-center', name: 'ACLC Speech Center' },
    { id: 'open-mic-mondays', name: 'Open Mic Mondays' },
    { id: 'aclc-debate-society', name: 'ACLC Debate Society' },
    { id: 'bulacan-speakers-guild', name: 'Bulacan Speakers Guild' },
    { id: 'aclc-communication-arts', name: 'ACLC Communication Arts' },
    { id: 'sta-maria-open-mic', name: 'Sta. Maria Open Mic' },
    { id: 'bulacan-open-mic', name: 'Bulacan Open Mic' },
    { id: 'malolos-open-mic', name: 'Malolos Open Mic' },
];

// FRONTEND ONLY: placeholder unread notification count.
const UNREAD_NOTIFICATIONS = 3;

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
        <aside className="fixed inset-y-0 left-0 z-30 flex w-[240px] flex-col bg-brand-dark text-white">
            <Link to="/home" className="px-5 pt-6 pb-7">
                <Logo light />
            </Link>

            <nav aria-label="Main" className="flex-1 overflow-y-auto px-3">
                <ul className="flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => (
                        <li key={item.to}>
                            <SidebarLink item={item} open={inGroups} />
                            {item.hasGroupList && inGroups && <GroupList />}
                        </li>
                    ))}
                </ul>
            </nav>

            <ProfileRow />
        </aside>
    );
}

/** One main link. Active: teal background with an orange edge on the left. */
function SidebarLink({ item, open }) {
    const Icon = item.icon;

    return (
        <NavLink
            to={item.to}
            className={({ isActive }) =>
                cn(
                    'relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors',
                    isActive
                        ? 'bg-brand font-semibold text-white'
                        : 'text-white/75 hover:bg-white/5 hover:text-white',
                )
            }
        >
            {({ isActive }) => (
                <>
                    {isActive && (
                        <span
                            aria-hidden="true"
                            className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent"
                        />
                    )}
                    <Icon aria-hidden="true" className="size-[18px] shrink-0" />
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

/** The user's joined groups, shown under "Groups" (max 3). */
function GroupList() {
    const groups = JOINED_GROUPS.slice(0, MAX_SIDEBAR_GROUPS);
    const hasMore = JOINED_GROUPS.length > MAX_SIDEBAR_GROUPS;

    return (
        <ul aria-label="Your groups" className="my-1 flex flex-col gap-0.5">
            {groups.map((group) => (
                <li key={group.id}>
                    <NavLink
                        to={`/groups/${group.id}`}
                        title={group.name}
                        className={({ isActive }) =>
                            cn(
                                'block truncate rounded-lg py-1.5 pr-3 pl-11 text-[13px] transition-colors',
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
                    <Link to="/groups" className="block py-1.5 pl-11 text-xs text-white/60 hover:text-white">
                        See all groups
                    </Link>
                </li>
            )}
        </ul>
    );
}

/** Signed-in user at the bottom, with the notifications bell. */
function ProfileRow() {
    const { user } = useAuth();
    const name = user.display_name ?? user.name;
    const subtitle = user.host_status === 'verified' ? 'Verified Host' : `@${user.username}`;

    return (
        <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
            <Link to="/settings" className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar name={name} src={user.avatar_url} />
                <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{name}</span>
                    <span className="block truncate text-xs text-mint-light">{subtitle}</span>
                </span>
            </Link>

            <Link
                to="/notifications"
                aria-label={`Notifications, ${UNREAD_NOTIFICATIONS} unread`}
                className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 hover:bg-white/15"
            >
                <Bell aria-hidden="true" className="size-[18px]" />
                {UNREAD_NOTIFICATIONS > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 grid min-w-[18px] place-items-center rounded-full border-2 border-brand-dark bg-danger-line px-1 text-[10px] font-bold">
                        {UNREAD_NOTIFICATIONS}
                    </span>
                )}
            </Link>
        </div>
    );
}

/** Profile photo, or the user's initials when there is none. */
function Avatar({ name, src }) {
    if (src) {
        return <img src={src} alt="" className="size-9 shrink-0 rounded-full object-cover" />;
    }

    const initials = (name ?? '')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">
            {initials}
        </span>
    );
}