// FRONTEND ONLY: the medals come from getMyBadges() in profile.api.js (sample data until the backend exists).
// Your profile (/profile), opened from the profile card at the top right: photo, display name, username, bio,
// and the medals you earned on private group leaderboards. Only you see it. Editing happens in Settings.

import { useMemo, useState } from 'react';
import { CalendarDays, Medal, Pencil, Trophy } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { useAuth } from '../../../hooks/useAuth';
import { cn } from '../../../lib/utils';
import PageState from '../../groups/components/PageState';
import Panel from '../../groups/components/Panel';
import useLoad from '../../settings/useLoad';
import { getMyBadges } from '../profile.api';

const MEDALS = {
    gold: { label: 'Gold', place: '1st place', ring: 'border-gold', soft: 'bg-gold-soft', text: 'text-gold' },
    silver: { label: 'Silver', place: '2nd place', ring: 'border-silver', soft: 'bg-silver-soft', text: 'text-silver' },
    bronze: { label: 'Bronze', place: '3rd place', ring: 'border-bronze', soft: 'bg-bronze-soft', text: 'text-bronze' },
};

const ALL = 'all';

export default function ProfilePage() {
    const { user } = useAuth();
    const { data, loading, error, reload } = useLoad(getMyBadges);

    return (
        <section>
            <title>Your profile · Khameo</title>
            <h1 className="text-[32px] leading-tight text-ink">Your profile</h1>
            <p className="mt-1 text-xs text-muted">Only you can see this page.</p>

            <div className="mt-6 space-y-4">
                <ProfileCard user={user} />
                <PageState loading={loading} error={error} onRetry={reload} label="your medals" className="h-[360px]">
                    {data && <Medals totals={data.totals} badges={data.badges} />}
                </PageState>
            </div>
        </section>
    );
}

/** Photo, names, bio and when you joined, with a way to edit them in Settings. */
function ProfileCard({ user }) {
    const name = user.display_name || user.name;

    return (
        <Panel className="p-6">
            <div className="flex flex-wrap items-start gap-5">
                <Avatar name={name} src={user.avatar_url} />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-display text-2xl leading-tight text-ink">{name}</h2>
                        {user.host_status === 'verified' && (
                            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                                Verified Host
                            </span>
                        )}
                    </div>
                    {user.username && <p className="mt-0.5 text-sm text-muted">@{user.username}</p>}
                    {user.bio ? (
                        <p className="mt-3 max-w-[640px] text-sm leading-relaxed whitespace-pre-line text-ink">{user.bio}</p>
                    ) : (
                        <p className="mt-3 text-sm text-muted">No bio yet. Add one in Settings so people know you.</p>
                    )}
                    {user.created_at && (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                            <CalendarDays aria-hidden="true" className="size-3.5" />
                            Joined {formatMonth(user.created_at)}
                        </p>
                    )}
                </div>
                <Button to="/settings" variant="secondary" size="sm">
                    <Pencil aria-hidden="true" className="size-4" />
                    Edit profile
                </Button>
            </div>
        </Panel>
    );
}

/** The medal totals, then every badge (filterable by group). */
function Medals({ totals, badges }) {
    const [groupId, setGroupId] = useState(ALL);
    // Each group you earned a medal in, in the order of your newest medal there.
    const groups = useMemo(() => {
        const seen = new Map();
        badges.forEach((badge) => seen.has(badge.group.id) || seen.set(badge.group.id, badge.group));
        return [...seen.values()];
    }, [badges]);
    const shown = groupId === ALL ? badges : badges.filter((badge) => badge.group.id === groupId);

    return (
        <>
            <div className="grid grid-cols-3 gap-4">
                {Object.entries(MEDALS).map(([medal, style]) => (
                    <div key={medal} className="flex items-center gap-4 rounded-card border border-divider bg-white p-5">
                        <MedalDisc medal={medal} />
                        <div>
                            <p className="font-display text-[28px] leading-none text-ink tabular-nums">{totals[medal]}</p>
                            <p className="mt-1 text-xs text-muted">
                                {style.label} · {style.place}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <Panel
                title="Badges"
                subtitle="Earned by finishing in the top 3 of a Unit leaderboard in your private groups."
                action={
                    groups.length > 1 && (
                        <div role="group" aria-label="Show badges from" className="flex flex-wrap justify-end gap-1.5">
                            <FilterChip active={groupId === ALL} onClick={() => setGroupId(ALL)}>
                                All groups
                            </FilterChip>
                            {groups.map((group) => (
                                <FilterChip
                                    key={group.id}
                                    active={groupId === group.id}
                                    onClick={() => setGroupId(group.id)}
                                >
                                    {group.name}
                                </FilterChip>
                            ))}
                        </div>
                    )
                }
            >
                {badges.length === 0 ? (
                    <div className="mt-4 rounded-xl bg-canvas px-6 py-10 text-center">
                        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
                            <Trophy aria-hidden="true" className="size-6" />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-ink">No medals yet</p>
                        <p className="mx-auto mt-1 max-w-[380px] text-xs text-muted">
                            Finish in the top 3 of your Unit’s leaderboard in a private group to earn your first one.
                        </p>
                    </div>
                ) : (
                    <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
                        {shown.map((badge) => (
                            <BadgeCard key={badge.id} badge={badge} />
                        ))}
                    </ul>
                )}
            </Panel>
        </>
    );
}

/** One medal: where and when it was earned, and the score. */
function BadgeCard({ badge }) {
    const style = MEDALS[badge.medal];

    return (
        <li className={cn('flex gap-3 rounded-xl border p-4', style.soft, 'border-transparent')}>
            <MedalDisc medal={badge.medal} small />
            <div className="min-w-0">
                <p className={cn('text-[11px] font-bold tracking-wide uppercase', style.text)}>
                    {style.label} · {ordinal(badge.rank)} place
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold text-ink" title={badge.board.label}>
                    {badge.board.kind === 'unit_total' ? 'Unit total' : badge.board.label}
                </p>
                <p className="truncate text-xs text-muted" title={`${badge.group.name} · ${badge.unit}`}>
                    {badge.group.name} · {badge.unit}
                </p>
                <p className="mt-2 text-[11px] text-muted">
                    Score <span className="font-semibold text-ink tabular-nums">{badge.score}</span> ·{' '}
                    {formatDay(badge.earned_at)}
                </p>
            </div>
        </li>
    );
}

function MedalDisc({ medal, small = false }) {
    const style = MEDALS[medal];
    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid shrink-0 place-items-center rounded-full border-2 bg-white',
                style.ring,
                style.text,
                small ? 'size-10' : 'size-12',
            )}
        >
            <Medal className={small ? 'size-5' : 'size-6'} />
        </span>
    );
}

function FilterChip({ active, onClick, children }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={cn(
                'h-7 max-w-[200px] truncate rounded-full px-2.5 text-xs font-semibold transition-colors',
                active ? 'bg-brand text-white' : 'bg-canvas text-ink hover:bg-divider',
            )}
        >
            {children}
        </button>
    );
}

/** Profile photo, or the initials when there is none. */
function Avatar({ name, src }) {
    if (src) return <img src={src} alt="" className="size-24 shrink-0 rounded-full object-cover" />;
    const initials = (name ?? '')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
    return (
        <span className="grid size-24 shrink-0 place-items-center rounded-full bg-brand-soft font-display text-3xl text-brand">
            {initials}
        </span>
    );
}

/** 1 → "1st" */
function ordinal(rank) {
    return { 1: '1st', 2: '2nd', 3: '3rd' }[rank] ?? `${rank}th`;
}

/** "2026-11-28T…" → "Nov 28, 2026" */
function formatDay(iso) {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** "2026-11-20T…" → "November 2026" */
function formatMonth(iso) {
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
