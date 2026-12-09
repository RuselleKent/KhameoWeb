// Overview (/groups/:groupId) for a Member of a private group: their Unit, what's assigned, their rank, the
// latest Coach feedback, what's coming up and the announcements. From getMyUnit() in memberUnit.api.js
// (docs/api-member-unit.md section 1).

import { useCallback, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { timeAgo } from '../../components/timeAgo';
import { leaveGroup } from '../../groups.api';
import { getMyUnit } from '../../memberUnit.api';
import { UnitActivityCards } from './UnitActivities';

export default function UnitMemberOverview() {
    const { group } = useOutletContext();
    const load = useCallback(() => getMyUnit(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="your Unit">
            {data && <OverviewView group={group} data={data} />}
        </PageState>
    );
}

function OverviewView({ group, data }) {
    const navigate = useNavigate();
    const [confirmLeave, setConfirmLeave] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [leaveFailed, setLeaveFailed] = useState(false);
    const base = `/groups/${group.id}`;
    const { unit } = data;

    async function leave() {
        setLeaving(true);
        setLeaveFailed(false);
        try {
            await leaveGroup(group.id);
            navigate('/groups');
        } catch {
            setLeaveFailed(true);
            setLeaving(false);
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-brand-soft px-4 py-2.5">
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">Your Unit · {unit.name}</span>
                <span className="flex-1 text-xs text-brand-dark">
                    Joined with Unit code {unit.code} · {unit.members} members ·{' '}
                    {unit.coach ? `Coach ${unit.coach}` : 'no Coach yet'}
                </span>
                <button
                    type="button"
                    onClick={() => setConfirmLeave(true)}
                    className="h-8 rounded-lg bg-[#FBE4E2] px-3 text-xs font-semibold text-danger hover:bg-[#F7D3CF]"
                >
                    Leave group
                </button>
                <Button to={`${base}/progress`} variant="ghostBrand" size="sm" className="h-8! bg-accent-soft! text-[#B84A0F]!">
                    My progress
                </Button>
            </div>

            <div className="grid grid-cols-4 gap-4">
                {data.stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-[1fr_360px] items-start gap-4">
                <UnitActivityCards groupId={group.id} activities={data.activities} className="grid-cols-2" />

                <aside className="space-y-4">
                    <Panel title={`${unit.name} leaderboard`} action={<span className="text-xs text-muted">Average of graded scores</span>}>
                        {data.leaderboard.length > 0 ? (
                            <ol className="mt-3">
                                {data.leaderboard.map((row) => (
                                    <li
                                        key={`${row.rank}-${row.name}`}
                                        className={cn(
                                            'flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm',
                                            row.you && 'bg-accent-soft font-semibold',
                                        )}
                                    >
                                        <span className="w-4 text-xs font-semibold text-accent">{row.rank}</span>
                                        <span className="flex-1 text-ink">{row.you ? `${row.name} · you` : row.name}</span>
                                        <span className="font-semibold text-ink tabular-nums">{row.score}</span>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <p className="mt-3 text-sm text-muted">The ranking appears once results are published.</p>
                        )}
                        <Button to={`${base}/leaderboard`} variant="neutral" size="sm" className="mt-3">
                            Open leaderboard
                        </Button>
                    </Panel>

                    <Panel
                        title="Latest from your Coach"
                        action={
                            data.coach_feedback && (
                                <span className="text-xs text-muted">
                                    {data.coach_feedback.activity} · {data.coach_feedback.score}
                                </span>
                            )
                        }
                    >
                        {data.coach_feedback ? (
                            <p className="mt-2 text-sm text-ink">“{data.coach_feedback.text}”</p>
                        ) : (
                            <p className="mt-2 text-sm text-muted">Feedback shows here once your results are published.</p>
                        )}
                        <Button to={`${base}/progress`} variant="ghostBrand" size="sm" className="mt-3 bg-brand-soft">
                            See my progress
                        </Button>
                    </Panel>

                    <Panel title="Coming up">
                        {data.coming_up.length > 0 ? (
                            <ul className="mt-3 space-y-2">
                                {data.coming_up.map((item) => (
                                    <li key={item.id} className="flex items-center gap-3 text-sm">
                                        <span className="w-12 shrink-0 text-xs font-semibold text-[#B84A0F]">{item.date}</span>
                                        <span className="flex-1 text-ink">{item.title}</span>
                                        <span className="text-xs text-muted">{item.status}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-3 text-sm text-muted">Nothing due right now.</p>
                        )}
                    </Panel>

                    <Panel title="Announcements" subtitle="Read only. Hosts post here.">
                        {data.announcements.length > 0 ? (
                            <ul className="mt-3 space-y-3">
                                {data.announcements.map((item) => (
                                    <li key={item.id}>
                                        <p className="text-xs text-muted">
                                            {item.author} · {timeAgo(item.created_at)} · {item.audience}
                                        </p>
                                        <p className="mt-0.5 text-sm text-ink">{item.body}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-3 text-sm text-muted">No announcements yet.</p>
                        )}
                    </Panel>

                    <Panel
                        title="Hosts and coach"
                        subtitle={[
                            unit.primary_host && `Primary Host · ${unit.primary_host}`,
                            unit.co_host && `Co-Host · ${unit.co_host}`,
                            unit.coach && `Coach · ${unit.coach}`,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    >
                        <p className="mt-2 text-xs text-muted">They see your submitted attempt only, never your other attempts.</p>
                    </Panel>
                </aside>
            </div>

            <ConfirmDialog
                open={confirmLeave}
                title="Leave this group?"
                confirmLabel="Leave group"
                loading={leaving}
                loadingText="Leaving…"
                onConfirm={leave}
                onCancel={() => setConfirmLeave(false)}
            >
                You’ll leave {unit.name} and lose access to its activities and leaderboard. To come back you’ll need the
                Unit code again.
                {leaveFailed && <span className="mt-2 block text-danger">Couldn’t leave the group. Try again.</span>}
            </ConfirmDialog>
        </div>
    );
}
