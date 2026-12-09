// Overview (/groups/:groupId) for the Primary Host of a private group: the group's numbers, what needs
// attention, and recent changes. From getOverview() in overview.api.js (docs/api-overview.md section 1).

import { useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import StatCard from '../../components/StatCard';
import { timeAgo } from '../../components/timeAgo';
import { getOverview } from '../../overview.api';

/** The group's numbers, what needs your attention, and recent changes. */
export default function GroupDashboard() {
    const { group } = useOutletContext();
    const load = useCallback(() => getOverview(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    const base = `/groups/${group.id}`;

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the Overview">
            {data && (
                <>
                    <div className="grid grid-cols-5 gap-4">
                        {data.stats.map((stat) => (
                            <StatCard key={stat.label} {...stat} />
                        ))}
                    </div>

                    <div className="mt-4 grid grid-cols-[1.6fr_1fr] items-start gap-4">
                        <Panel
                            title="Needs your attention"
                            subtitle="Open items across members, Units, activities and grading."
                        >
                            {data.attention.length > 0 ? (
                                <table className="mt-4 w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-divider text-left text-xs text-muted">
                                            <th className="py-2 font-normal">Item</th>
                                            <th className="py-2 font-normal">Count</th>
                                            <th className="py-2">
                                                <span className="sr-only">Action</span>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.attention.map((item) => (
                                            <tr key={item.id} className="border-b border-divider last:border-b-0">
                                                <td className="py-2.5 font-semibold text-ink">{item.label}</td>
                                                <td className="py-2.5">
                                                    <Pill tone={item.tone}>{item.count}</Pill>
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    <Button to={`${base}/${item.to}`} variant="neutral" size="sm">
                                                        {item.action}
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="mt-4 text-sm text-muted">You’re all caught up. Nothing needs you right now.</p>
                            )}
                        </Panel>

                        <Panel title="Recent changes" subtitle="Recorded with who did it and when.">
                            <Link
                                to={`${base}/settings/history`}
                                className="mt-1 inline-block text-xs font-semibold text-[#B84A0F] underline"
                            >
                                Open full history →
                            </Link>

                            <ul className="mt-3">
                                {data.changes.map((change) => (
                                    <li
                                        key={change.id}
                                        className="flex items-center justify-between gap-4 border-b border-divider py-2.5 text-xs last:border-b-0"
                                    >
                                        <span className="text-ink">{change.text}</span>
                                        <span className="shrink-0 text-muted">{timeAgo(change.at)}</span>
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </div>
                </>
            )}
        </PageState>
    );
}
