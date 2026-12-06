// Analytics (/groups/:groupId/analytics) for the Primary Host of a public group. Public groups have no scores,
// so this counts slots, submissions, Claps and Coach feedback. From getAnalytics() in overview.api.js.

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { ACTIVITY_STATES } from '../../components/activityStates';
import { getAnalytics } from '../../overview.api';

/** How active the group is, overall and per activity. */
export default function PublicHostAnalytics() {
    const { group } = useOutletContext();
    const load = useCallback(() => getAnalytics(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the analytics">
            {data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-4 gap-4">
                        {data.stats.map((stat) => (
                            <StatCard key={stat.label} {...stat} />
                        ))}
                    </div>

                    <Panel title="By activity">
                        {data.activities.length > 0 ? (
                            <table className="mt-3 w-full text-sm">
                                <thead>
                                    <tr className="border-y border-divider text-left text-xs text-muted">
                                        <th className="py-2.5 font-normal">Activity</th>
                                        <th className="w-28 py-2.5 font-normal">State</th>
                                        <th className="w-32 py-2.5 font-normal">Slots</th>
                                        <th className="w-32 py-2.5 font-normal">Submitted</th>
                                        <th className="w-32 py-2.5 font-normal">Claps</th>
                                        <th className="w-36 py-2.5 font-normal">Coach feedback</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.activities.map((row) => (
                                        <tr key={row.id} className="border-b border-divider last:border-b-0">
                                            <td className="py-3 text-ink">{row.activity}</td>
                                            <td className="py-3 text-xs text-muted">{ACTIVITY_STATES[row.state]?.label}</td>
                                            <td className="py-3 text-ink tabular-nums">{row.slots}</td>
                                            <td className="py-3 text-ink tabular-nums">{row.submitted}</td>
                                            <td className="py-3 font-semibold text-ink tabular-nums">{row.reactions}</td>
                                            <td className="py-3 text-success tabular-nums">{row.feedback}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="mt-3 text-sm text-muted">No activities yet.</p>
                        )}
                    </Panel>
                </div>
            )}
        </PageState>
    );
}
