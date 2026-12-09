// Layout for every group dashboard page. Loads the group from getGroup() in groups.api.js (docs/api-groups.md).
// Before the tabs it shows what needs you first: the welcome screen (until you agree), an ownership transfer
// waiting for your answer, a pending deletion, and (a public group's Primary Host) the launch progress.

import { useCallback, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { cn } from '../../../lib/utils';
import useLoad from '../../settings/useLoad';
import { getGroup } from '../groups.api';
import { WelcomeCard } from '../pages/public-host/PublicHostWelcomeScreen';
import { acceptTransfer, agreeToWelcome, declineTransfer } from '../settings.api';
import { formatLongDate } from '../../home/dates';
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

    const loadGroup = useCallback(() => getGroup(groupId), [groupId]);
    const { data: group, setData: setGroup, loading, error, reload } = useLoad(loadGroup);

    if (loading) {
        return <div role="status" aria-label="Loading" className="h-[220px] animate-pulse rounded-card bg-divider/60" />;
    }

    // 404: the group doesn't exist, or you aren't in it (the API doesn't say which, on purpose).
    if (error?.response?.status === 404) {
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

    if (error) {
        return (
            <section className="mx-auto max-w-[560px] py-16 text-center">
                <title>Group · Khameo</title>
                <p className="text-sm font-semibold text-ink">Couldn’t load this group.</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={reload}>
                    Try again
                </Button>
            </section>
        );
    }

    // The welcome screen comes first: members enter the group from it.
    if (group.welcome) {
        return <WelcomeGate group={group} onEntered={() => setGroup({ ...group, welcome: null })} />;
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

            {group.deletesAt && (
                <p className="mb-4 rounded-xl bg-[#FBE4E2] px-4 py-3 text-xs text-danger">
                    This group will be deleted on {formatLongDate(group.deletesAt)}. The Primary Host can cancel it in
                    History & settings → Danger zone.
                </p>
            )}
            {group.transferForMe && <TransferRequest group={group} onAnswered={reload} />}
            {group.myRole === 'primary_host' && group.launch && !group.launch.launched && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3">
                    <p className="text-xs text-ink">
                        <span className="font-semibold">Not in Explore yet.</span> {group.launch.joined} of{' '}
                        {group.launch.required} members have joined. Your group is listed once{' '}
                        {group.launch.required} join.
                    </p>
                    <Button to={`${base}/launch`} variant="accent" size="sm">
                        Launch checklist
                    </Button>
                </div>
            )}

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
                <Outlet context={{ group, setPageCrumb, reloadGroup: reload }} />
            </div>
        </section>
    );
}

/** True when a tab should look selected on another page too (`alsoActiveOn`, e.g. Overview on "My progress"). */
function isAlsoActive(tab, pathname, base) {
    return (tab.alsoActiveOn ?? []).some((path) => pathname.startsWith(`${base}/${path}`));
}

/** The group's welcome screen, before a member's first visit (and again after the rules change, if asked). */
function WelcomeGate({ group, onEntered }) {
    const [entering, setEntering] = useState(false);
    const [failed, setFailed] = useState(false);

    async function enter() {
        setEntering(true);
        setFailed(false);
        try {
            await agreeToWelcome(group.id);
            onEntered();
        } catch {
            setFailed(true);
            setEntering(false);
        }
    }

    return (
        <section className="mx-auto max-w-[460px] py-10">
            <title>{`${group.name} · Khameo`}</title>
            <WelcomeCard welcome={group.welcome} group={group} interactive entering={entering} onEnter={enter} />
            {failed && <p className="mt-3 text-center text-xs text-danger">Couldn’t enter the group. Try again.</p>}
        </section>
    );
}

/** "Alex asked you to become the Primary Host": accept or decline. */
function TransferRequest({ group, onAnswered }) {
    const [busy, setBusy] = useState(null);
    const [failed, setFailed] = useState(false);
    const transfer = group.transferForMe;

    async function answer(kind) {
        setBusy(kind);
        setFailed(false);
        try {
            await (kind === 'accept' ? acceptTransfer(group.id, transfer.id) : declineTransfer(group.id, transfer.id));
            onAnswered();
        } catch {
            setFailed(true);
            setBusy(null);
        }
    }

    return (
        <div className="mb-4 flex items-center gap-4 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3">
            <div className="flex-1 text-sm text-ink">
                <p className="font-semibold">{transfer.from} asked you to become the Primary Host of {group.name}.</p>
                <p className="mt-0.5 text-xs text-muted">
                    You’d run the group, its Units and its settings. {failed && 'That didn’t go through. Try again.'}
                </p>
            </div>
            <Button variant="neutral" size="sm" disabled={Boolean(busy)} loading={busy === 'decline'} onClick={() => answer('decline')}>
                Decline
            </Button>
            <Button size="sm" disabled={Boolean(busy)} loading={busy === 'accept'} onClick={() => answer('accept')}>
                Accept
            </Button>
        </div>
    );
}
