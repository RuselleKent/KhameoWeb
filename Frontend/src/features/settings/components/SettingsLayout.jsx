// Shared frame of every Settings page (/settings/...): title, Sign out, the left menu,
// the page itself in the middle, and the account summary on the right.

import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import { formatDay } from '../../../lib/formatDate';
import { cn } from '../../../lib/utils';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import { getAccountSummary } from '../settings.api';
import useLoad from '../useLoad';

// One link per page. `to` is added to /settings ('' is the first page).
const SECTIONS = [
    { to: '', label: 'Profile identity' },
    { to: 'roles', label: 'Role and audiences' },
    { to: 'account', label: 'Account and security' },
    { to: 'groups', label: 'Group access' },
    { to: 'notifications', label: 'Notifications' },
];

// Fixed text for the "What each role can do" card.
const ROLE_GUIDE = [
    {
        role: 'Host',
        text: 'Manages group settings, privacy, member roles, rubrics, and live rehearsals. Can override grades.',
    },
    {
        role: 'Coach',
        text: 'Creates rubrics and tasks, sees AI drafts, overrides or grades manually, and launches live rehearsals.',
    },
    {
        role: 'Participant',
        text: 'Submits recordings, sees their own AI feedback, and joins and speaks in live rehearsals.',
    },
];

/**
 * Pages read the user from useAuth themselves. Through the Outlet they get `refreshSummary()`,
 * which reloads the account summary on the right after something it shows changes (e.g. leaving a group).
 */
export default function SettingsLayout() {
    const { user, logout } = useAuth();
    const summary = useLoad(getAccountSummary);
    const [signingOut, setSigningOut] = useState(false);

    // RequireAuth sends the user to /login once they're signed out.
    async function signOut() {
        setSigningOut(true);
        try {
            await logout();
        } finally {
            setSigningOut(false);
        }
    }

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>Settings · Khameo</title>

            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">Settings</h1>
                    <p className="mt-1 text-sm text-muted">Your identity and account security across Khameo.</p>
                </div>
                <Button variant="secondary" size="sm" loading={signingOut} loadingText="Signing out…" onClick={signOut}>
                    Sign out
                </Button>
            </div>

            <div className="mt-6 grid grid-cols-[180px_1fr_260px] items-start gap-4">
                <nav aria-label="Settings sections" className="rounded-card border border-divider bg-white p-2">
                    {SECTIONS.map((section) => (
                        <NavLink
                            key={section.label}
                            to={section.to ? `/settings/${section.to}` : '/settings'}
                            end
                            className={({ isActive }) =>
                                cn(
                                    'block rounded-lg px-3 py-2.5 text-sm transition-colors',
                                    isActive
                                        ? 'bg-brand-soft font-semibold text-brand-dark'
                                        : 'text-ink hover:bg-canvas',
                                )
                            }
                        >
                            {section.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="min-w-0">
                    <Outlet context={{ refreshSummary: summary.reload }} />
                </div>

                <aside className="space-y-4">
                    <AccountStatus emailVerified={Boolean(user?.email_verified_at)} summary={summary.data} />

                    <Panel title="What each role can do">
                        <dl className="mt-2">
                            {ROLE_GUIDE.map((item) => (
                                <div key={item.role} className="border-t border-divider py-3">
                                    <dt className="text-sm font-semibold text-ink">{item.role}</dt>
                                    <dd className="mt-0.5 text-xs text-muted">{item.text}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="text-xs text-muted">
                            Solo Practice, your profile, and the public directory are open to everyone.
                        </p>
                    </Panel>
                </aside>
            </div>
        </section>
    );
}

/** Email status, member since and how many groups you're in. */
function AccountStatus({ emailVerified, summary }) {
    return (
        <Panel title="Account status">
            <dl className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                    <dt className="text-muted">Email</dt>
                    <dd>
                        <Pill tone={emailVerified ? 'success' : 'warning'}>
                            {emailVerified ? 'Verified' : 'Not verified'}
                        </Pill>
                    </dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-muted">Member since</dt>
                    <dd className="font-semibold text-ink">{summary ? formatDay(summary.member_since) : '…'}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-muted">Groups</dt>
                    <dd className="font-semibold text-ink">{summary ? summary.groups_count : '…'}</dd>
                </div>
            </dl>
        </Panel>
    );
}