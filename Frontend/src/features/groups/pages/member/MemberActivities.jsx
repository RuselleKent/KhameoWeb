// Activities (/groups/:groupId, first tab) for a Member of a public group: the next thing due, their numbers,
// the activities open now (join a slot, wait for one, or get notified) and past activities.
// From public.api.js (docs/api-public-groups.md sections 1 and 3). Recording is Khameo's recorder (the Brain).

import { useCallback, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatEventTime } from '../../../../lib/formatDate';
import useLoad from '../../../settings/useLoad';
import MemberActivityCard from '../../components/MemberActivityCard';
import PageState from '../../components/PageState';
import StatCard from '../../components/StatCard';
import { memberCard } from '../../components/publicActivityCards';
import { getPublicActivities, joinActivity, leaveActivity, setWatching } from '../../public.api';

export default function MemberActivities() {
    const { group } = useOutletContext();
    const load = useCallback(() => getPublicActivities(group.id), [group.id]);
    const { data, setData, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the activities">
            {data && <ActivitiesView group={group} activities={data.activities} setData={setData} reload={reload} />}
        </PageState>
    );
}

function ActivitiesView({ group, activities, setData, reload }) {
    const [busyId, setBusyId] = useState(null);
    const [actionError, setActionError] = useState('');
    const base = `/groups/${group.id}`;

    const current = activities.filter((activity) => ['open', 'scheduled'].includes(activity.state)).sort((a, b) => a.due_at.localeCompare(b.due_at));
    const past = activities.filter((activity) => ['locked', 'published'].includes(activity.state));
    const dueNext = current.find((activity) => activity.state === 'open' && activity.my.slot_number && !activity.my.submission_id);

    const mine = activities.filter((activity) => activity.my.slot_number);
    const submitted = activities.filter((activity) => activity.my.submission_id);
    const stats = [
        { label: 'Submitted', value: `${submitted.length} of ${mine.length}`, note: 'Activities you joined' },
        { label: 'Open now', value: activities.filter((activity) => activity.state === 'open').length, note: 'Join to take a slot' },
        { label: 'Waitlists', value: activities.filter((activity) => activity.my.waiting_position).length, note: 'Waiting for a slot' },
        { label: 'In the Feed', value: past.filter((activity) => activity.my.submission_id && activity.state === 'published').length, note: 'Your published takes', highlight: true },
    ];

    async function act(activity, kind) {
        setBusyId(activity.id);
        setActionError('');
        try {
            if (kind === 'join') {
                const updated = await joinActivity(group.id, activity.id);
                setData((data) => ({ ...data, activities: data.activities.map((item) => (item.id === activity.id ? updated : item)) }));
                return;
            }
            if (kind === 'leave') await leaveActivity(group.id, activity.id);
            if (kind === 'watch' || kind === 'unwatch') await setWatching(group.id, activity.id, kind === 'watch');
            reload();
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'That didn’t work. Try again.');
        } finally {
            setBusyId(null);
        }
    }

    return (
        <div className="space-y-6">
            {dueNext && (
                <section className="flex items-center gap-4 rounded-card border border-accent/30 bg-accent-soft p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-ink">
                        <CalendarClock aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#B84A0F]">Due {formatEventTime(dueNext.due_at)}</p>
                        <h2 className="mt-0.5 text-base leading-tight text-ink">
                            {dueNext.title} · {dueNext.type}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted">
                            Slot #{dueNext.my.slot_number} is yours · {dueNext.my.attempts_used} of {dueNext.attempts} attempts used
                        </p>
                    </div>
                </section>
            )}

            <section aria-label="Your numbers" className="grid grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </section>

            {actionError && <p className="text-xs text-danger">{actionError}</p>}

            <section>
                <h2 className="text-lg leading-tight text-ink">Open now</h2>
                <p className="mt-1 text-xs text-muted">Join an activity to get a slot. Only members who join see the prompt and record.</p>
                {current.length > 0 ? (
                    <div className="mt-3 grid grid-cols-3 gap-4">
                        {current.map((activity) => {
                            const card = memberCard(activity, base);
                            return (
                                <MemberActivityCard
                                    key={activity.id}
                                    activity={{ ...card, action: { ...card.action, disabled: card.action.disabled || busyId === activity.id } }}
                                    onAction={card.action.kind ? () => act(activity, card.action.kind) : undefined}
                                />
                            );
                        })}
                    </div>
                ) : (
                    <p className="mt-3 rounded-card border border-dashed border-line bg-white px-6 py-8 text-center text-sm text-muted">
                        Nothing open right now. New activities show up here.
                    </p>
                )}
            </section>

            <section>
                <h2 className="text-lg leading-tight text-ink">Past activities</h2>
                <p className="mt-1 text-xs text-muted">Your recordings, Claps and Coach feedback.</p>
                {past.length > 0 ? (
                    <div className="mt-3 grid grid-cols-3 gap-4">
                        {past.map((activity) => (
                            <MemberActivityCard key={activity.id} activity={memberCard(activity, base)} />
                        ))}
                    </div>
                ) : (
                    <p className="mt-3 text-sm text-muted">No past activities yet.</p>
                )}
            </section>

            <Button to={`${base}/submissions`} variant="neutral" size="sm">
                All my submissions
            </Button>
        </div>
    );
}
