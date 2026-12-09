// "Create group", step 3 for a public group (/groups/:groupId/launch): the launch requirements.
// A public group is listed in Explore only once LAUNCH_MEMBERS people (besides its Primary Host) have joined
// (docs/api-groups.md sections 2 and 9). Until then the Primary Host shares the invite link and approves the
// requests. Reads getGroup() and getPublicJoinRequests(); the Overview links back here until it launches.

import { useCallback } from 'react';
import { Check, CircleCheck, Copy, RefreshCw, Rocket } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import useCopy from '../../../rehearsal/useCopy';
import useLoad from '../../../settings/useLoad';
import CreateGroupSteps from '../../components/CreateGroupSteps';
import Panel from '../../components/Panel';
import { getGroup } from '../../groups.api';
import { getPublicJoinRequests } from '../../public.api';

export default function GroupLaunch() {
    const { groupId } = useParams();
    const load = useCallback(
        () => Promise.all([getGroup(groupId), getPublicJoinRequests(groupId)]).then(([group, joining]) => ({ group, joining })),
        [groupId],
    );
    const { data, loading, error, reload } = useLoad(load);
    const [copied, copy] = useCopy();

    if (loading && !data) {
        return (
            <section className="mx-auto max-w-[1200px]">
                <div role="status" aria-label="Loading" className="h-[420px] animate-pulse rounded-card bg-divider/60" />
            </section>
        );
    }

    if (error) {
        return (
            <section className="mx-auto max-w-[560px] py-16 text-center">
                <title>Launch your group · Khameo</title>
                <p className="text-sm font-semibold text-ink">Couldn’t load your group’s launch checklist.</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={reload}>
                    Try again
                </Button>
            </section>
        );
    }

    const { group, joining } = data;

    // Only a public group's Primary Host launches it; everyone else goes to the group.
    if (!group.launch || group.myRole !== 'primary_host') {
        return <Navigate to={`/groups/${group.id}`} replace />;
    }

    const { required, joined, launched } = group.launch;
    const left = Math.max(0, required - joined);
    const percent = Math.min(100, Math.round((joined / required) * 100));
    const waiting = joining.requests.length;

    const checklist = [
        { label: 'Group created', done: true },
        { label: 'Rules set', done: true, note: 'Edit them anytime in Settings → Welcome screen.' },
        {
            label: `${required} members joined`,
            done: launched,
            note: launched ? 'Your group is listed in Explore.' : `${joined} of ${required} so far.`,
        },
        {
            label: 'Listed in Explore',
            done: launched,
            note: launched ? 'Anyone can find it and ask to join.' : 'Happens on its own when the last member joins.',
        },
    ];

    return (
        <section className="mx-auto max-w-[1200px]">
            <title>{`Launch ${group.name} · Khameo`}</title>

            <p className="text-xs text-muted">
                <Link to="/groups" className="hover:text-ink">
                    Groups
                </Link>
                {' / '}
                <Link to={`/groups/${group.id}`} className="hover:text-ink">
                    {group.name}
                </Link>
                {' / Launch'}
            </p>
            <h1 className="mt-1 text-[32px] leading-tight text-ink">
                {launched ? `${group.name} is live` : 'Launch your group'}
            </h1>

            <div className="mt-5">
                <CreateGroupSteps current={2} privacy="public" />
            </div>

            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_400px]">
                <div className="space-y-4">
                    <Panel
                        title="Launch requirement"
                        subtitle={`Public groups appear in Explore once ${required} members join. Until then, only people with your invite link can find it.`}
                    >
                        <div className="mt-5 flex items-end justify-between gap-4">
                            <p className="text-ink">
                                <span className="font-display text-[40px] leading-none tabular-nums">{joined}</span>
                                <span className="text-lg text-muted tabular-nums"> / {required}</span>
                                <span className="ml-2 text-sm text-muted">members joined</span>
                            </p>
                            <p className={cn('text-sm font-semibold', launched ? 'text-success' : 'text-accent')}>
                                {launched ? 'Launched' : `${left} to go`}
                            </p>
                        </div>
                        <div
                            role="progressbar"
                            aria-label="Members joined"
                            aria-valuemin={0}
                            aria-valuemax={required}
                            aria-valuenow={Math.min(joined, required)}
                            className="mt-3 h-2.5 overflow-hidden rounded-full bg-divider"
                        >
                            <span
                                className={cn('block h-full rounded-full transition-all', launched ? 'bg-success' : 'bg-accent')}
                                style={{ width: `${percent}%` }}
                            />
                        </div>
                        <p className="mt-2 text-xs text-muted">
                            You, the Primary Host, don’t count. Members count once you approve their request.
                        </p>

                        {!launched && (
                            <div className="mt-6 border-t border-divider pt-5">
                                <p className="text-sm font-semibold text-ink">Share your invite link</p>
                                <p className="mt-0.5 text-xs text-muted">
                                    Send it to classmates, coworkers or friends who want to practise speaking.
                                </p>
                                {joining.invite_link_active ? (
                                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                        <p className="flex h-10 min-w-0 flex-1 items-center truncate rounded-xl border border-divider bg-canvas px-3 text-sm text-ink">
                                            {joining.invite_link}
                                        </p>
                                        <Button size="sm" onClick={() => copy(joining.invite_link)}>
                                            {copied ? (
                                                <Check aria-hidden="true" className="size-4" />
                                            ) : (
                                                <Copy aria-hidden="true" className="size-4" />
                                            )}
                                            {copied ? 'Copied' : 'Copy link'}
                                        </Button>
                                    </div>
                                ) : (
                                    <p className="mt-3 rounded-xl bg-accent-soft p-3 text-xs text-[#B84A0F]">
                                        Your invite link is turned off. Turn it on in{' '}
                                        <Link to={`/groups/${group.id}/settings/access`} className="font-semibold underline">
                                            Settings → Access & activity
                                        </Link>
                                        .
                                    </p>
                                )}
                            </div>
                        )}
                    </Panel>

                    {!launched && (
                        <Panel
                            title="Join requests"
                            subtitle="People who used your link wait here until you approve them."
                            action={
                                <Button variant="ghost" size="sm" onClick={reload} loading={loading} loadingText="Refreshing…">
                                    <RefreshCw aria-hidden="true" className="size-4" />
                                    Refresh
                                </Button>
                            }
                        >
                            {waiting > 0 ? (
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft p-3">
                                    <p className="text-sm text-ink">
                                        <span className="font-semibold">{waiting}</span>{' '}
                                        {waiting === 1 ? 'person is' : 'people are'} waiting for your approval.
                                    </p>
                                    <Button to={`/groups/${group.id}/members/requests`} variant="accent" size="sm">
                                        Review requests
                                    </Button>
                                </div>
                            ) : (
                                <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
                                    No requests yet. Share your link to get your first members.
                                </p>
                            )}
                        </Panel>
                    )}
                </div>

                <div className="space-y-4">
                    <Panel title="Checklist">
                        <ol className="mt-4 space-y-3">
                            {checklist.map((item) => (
                                <li key={item.label} className="flex gap-3">
                                    <span
                                        className={cn(
                                            'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full',
                                            item.done ? 'bg-success text-white' : 'border-2 border-divider',
                                        )}
                                    >
                                        {item.done && <Check aria-hidden="true" className="size-3" strokeWidth={3} />}
                                    </span>
                                    <div>
                                        <p className={cn('text-sm', item.done ? 'font-semibold text-ink' : 'text-ink')}>
                                            {item.label}
                                            <span className="sr-only">{item.done ? ' (done)' : ' (not yet)'}</span>
                                        </p>
                                        {item.note && <p className="mt-0.5 text-xs text-muted">{item.note}</p>}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </Panel>

                    {launched ? (
                        <div className="flex gap-2 rounded-xl bg-success-soft p-3 text-xs">
                            <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success" />
                            <p className="text-ink">Your group is live in Explore. New people can find it and ask to join.</p>
                        </div>
                    ) : (
                        <div className="flex gap-2 rounded-xl bg-accent-soft p-3 text-xs">
                            <Rocket aria-hidden="true" className="size-4 shrink-0 text-[#B84A0F]" />
                            <p className="text-muted">
                                You can already run activities with the members you have. Come back here from the
                                Overview anytime.
                            </p>
                        </div>
                    )}

                    <Button to={`/groups/${group.id}`} variant="accent" size="sm">
                        Go to group dashboard
                    </Button>
                </div>
            </div>
        </section>
    );
}
