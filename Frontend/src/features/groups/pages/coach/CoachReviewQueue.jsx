// The Review queue (/groups/:groupId, first tab) for a Coach of a private group: submissions waiting for a
// grade from the Units the Primary Host assigned to them. From getReviewQueue() in grading.api.js
// (docs/api-grading.md section 1). "Review" opens EvaluateSubmission.

import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { initials } from '../../components/timeAgo';
import { getReviewQueue } from '../../grading.api';

export default function CoachReviewQueue() {
    const { group } = useOutletContext();
    const load = useCallback(() => getReviewQueue(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the Review queue">
            {data && <QueueView group={group} data={data} />}
        </PageState>
    );
}

function QueueView({ group, data }) {
    const [unit, setUnit] = useState('all');
    const queue = data.queue.filter((item) => unit === 'all' || item.unit_id === unit);
    const base = `/groups/${group.id}`;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {data.stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-[1fr_360px] items-start gap-4">
                <Panel title="Review queue" subtitle="AI drafts are visible only to staff until you submit a grade.">
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink">Your Units</span>
                        {[{ id: 'all', label: 'All my Units', count: data.queue.length }, ...data.units].map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={unit === item.id}
                                onClick={() => setUnit(item.id)}
                                className={cn(
                                    'h-7 rounded-full px-2.5 text-xs font-semibold transition-colors',
                                    unit === item.id ? 'bg-brand text-white' : 'bg-canvas text-ink hover:bg-divider',
                                )}
                            >
                                {item.label} · {item.count}
                            </button>
                        ))}
                    </div>

                    {queue.length > 0 ? (
                        <table className="mt-3 w-full text-sm">
                            <thead>
                                <tr className="border-b border-divider text-left text-xs text-muted">
                                    <th className="py-2.5 font-normal">Member</th>
                                    <th className="py-2.5 font-normal">Activity</th>
                                    <th className="py-2.5 font-normal">Submitted</th>
                                    <th className="py-2.5 font-normal">AI draft</th>
                                    <th className="py-2.5 font-normal">Flag</th>
                                    <th className="py-2.5">
                                        <span className="sr-only">Action</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {queue.map((item) => (
                                    <tr key={item.id} className="border-b border-divider last:border-b-0">
                                        <td className="py-3 text-ink">{item.member}</td>
                                        <td className="py-3 text-ink">
                                            {item.activity} · {item.unit}
                                        </td>
                                        <td className="py-3 text-ink">{formatShortDay(item.submitted_at)}</td>
                                        <td className="py-3 font-semibold text-ink tabular-nums">{item.ai_score ?? '–'}</td>
                                        <td className={cn('py-3 text-xs', item.flag === 'Draft saved' ? 'text-[#B84A0F]' : 'text-danger')}>
                                            {item.flag}
                                        </td>
                                        <td className="py-3 text-right">
                                            <Button to={`${base}/review/${item.id}`} variant="neutral" size="sm">
                                                Review
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-4 text-sm text-muted">Nothing to grade. You’re all caught up.</p>
                    )}
                </Panel>

                <aside className="space-y-4">
                    <Panel title="Needs attention">
                        {data.attention.length > 0 ? (
                            <ul className="mt-3 space-y-3">
                                {data.attention.map((person) => (
                                    <li key={person.name} className="flex items-center gap-3">
                                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                                            {initials(person.name)}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-ink">{person.name}</p>
                                            <p className="text-xs text-muted">{person.reason}</p>
                                        </div>
                                        <Button to={`${base}/members`} variant="neutral" size="sm">
                                            Open
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-3 text-sm text-muted">Every member is keeping up.</p>
                        )}
                    </Panel>

                    <Panel title="Activities">
                        <ul className="mt-3 space-y-3">
                            {data.activities.map((activity) => (
                                <li key={activity.id}>
                                    <p className="text-sm font-semibold text-ink">{activity.title}</p>
                                    <p className="text-xs text-muted">
                                        {activity.state === 'open' ? 'Due' : 'Closed'} {formatShortDay(activity.due_at)} ·{' '}
                                        {activity.submitted} of {activity.expected} submitted · {activity.graded} graded
                                    </p>
                                </li>
                            ))}
                        </ul>
                        <Button to={`${base}/analytics`} variant="ghostBrand" size="sm" className="mt-4 bg-brand-soft">
                            Open class analytics
                        </Button>
                    </Panel>
                </aside>
            </div>
        </div>
    );
}
