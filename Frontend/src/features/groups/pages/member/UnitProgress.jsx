// "My progress" (/groups/:groupId/progress) for a Member of a private group: their averages, each activity's
// pillar scores, and what to work on. From getMyProgress() in memberUnit.api.js (docs/api-member-unit.md section 4).

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { getMyProgress } from '../../memberUnit.api';

// Scores under this are shown in red.
const LOW_SCORE = 60;

const PILLARS = ['content', 'delivery', 'structure', 'engagement', 'custom'];

// How each row's status reads, and its colour.
const STATUS = {
    published: { label: 'Published', className: 'text-success' },
    grading: { label: 'Locked · being graded', className: 'text-[#B84A0F]' },
    open: { label: 'Open', className: 'text-muted' },
    missed: { label: 'Missed', className: 'text-danger' },
};

export default function UnitProgress() {
    const { group } = useOutletContext();
    const load = useCallback(() => getMyProgress(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="your progress">
            {data && <ProgressView data={data} />}
        </PageState>
    );
}

function ProgressView({ data }) {
    const stats = [
        {
            label: 'My average',
            value: data.average ?? '—',
            note: data.rank ? `#${data.rank} of ${data.ranked} in ${data.unit}` : `Not ranked yet in ${data.unit}`,
        },
        { label: 'Graded', value: `${data.graded} of ${data.total}`, note: 'Activities that have opened' },
        { label: 'Strongest pillar', value: data.strongest?.pillar ?? '—', note: data.strongest ? String(data.strongest.score) : 'After your first result' },
        { label: 'Work on', value: data.weakest?.pillar ?? '—', note: data.weakest ? String(data.weakest.score) : 'After your first result' },
    ];

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Your average is the plain average of your graded activities. Scores show only after the Primary Host
                publishes your Unit’s results.
            </p>

            <Panel title="My scores by activity" subtitle="Your graders’ scores. Custom criteria are graded by hand, not by AI.">
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-y border-divider text-left text-xs text-muted">
                            <th className="py-2.5 font-normal">Activity</th>
                            <th className="w-24 py-2.5 font-normal">Content</th>
                            <th className="w-24 py-2.5 font-normal">Delivery</th>
                            <th className="w-24 py-2.5 font-normal">Structure</th>
                            <th className="w-28 py-2.5 font-normal">Engagement</th>
                            <th className="w-20 py-2.5 font-normal">Custom</th>
                            <th className="w-20 py-2.5 font-normal">Final</th>
                            <th className="w-40 py-2.5 font-normal">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.rows.map((row) => (
                            <tr key={row.id} className="border-b border-divider last:border-b-0">
                                <td className="py-3 text-ink">
                                    {row.activity} · {formatShortDay(row.due_at)}
                                </td>
                                {PILLARS.map((pillar) => (
                                    <td key={pillar} className="py-3 text-ink tabular-nums">
                                        {row.scores ? (row.scores[pillar] ?? '—') : ''}
                                    </td>
                                ))}
                                <td className="py-3 font-semibold text-ink tabular-nums">{row.final ?? ''}</td>
                                <td className={cn('py-3 text-xs', STATUS[row.status].className)}>
                                    {STATUS[row.status].label}
                                    {row.status === 'open' && (row.submitted ? ' · submitted' : ' · not submitted')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Panel>

            <div className="grid grid-cols-[1fr_420px] items-start gap-4">
                <Panel title="My weakest factors" subtitle={`From your ${data.graded} graded activities.`}>
                    {data.factors.length > 0 ? (
                        <table className="mt-3 w-full text-sm">
                            <thead>
                                <tr className="border-y border-divider text-left text-xs text-muted">
                                    <th className="py-2.5 font-normal">Factor</th>
                                    <th className="w-20 py-2.5 font-normal">Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.factors.map((factor) => (
                                    <tr key={factor.name} className="border-b border-divider last:border-b-0">
                                        <td className="py-3 text-ink">{factor.name}</td>
                                        <td className={cn('py-3 font-semibold tabular-nums', factor.score < LOW_SCORE ? 'text-danger' : 'text-ink')}>
                                            {factor.score}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-3 text-sm text-muted">These show after your first published result.</p>
                    )}
                </Panel>
                <Panel title="Practice in Solo" subtitle="Work on your weakest factors before the next activity.">
                    <Button to="/practice" size="sm" className="mt-3">
                        Start a Solo session
                    </Button>
                </Panel>
            </div>
        </div>
    );
}
