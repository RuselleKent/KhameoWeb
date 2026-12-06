// Overview (/groups/:groupId) for a Co-Host of a public group: what the Primary Host lets them do, a few numbers,
// and what needs them now. From getOverview() in overview.api.js (docs/api-overview.md section 4).

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import StatCard from '../../components/StatCard';
import { getOverview } from '../../overview.api';
import { ActivitiesPanel, AttentionPanel } from '../public-host/PublicHostOverview';

export default function PublicCohostOverview() {
    const { group } = useOutletContext();
    const load = useCallback(() => getOverview(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    const base = `/groups/${group.id}`;

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the Overview">
            {data && (
                <div className="space-y-4">
                    <Panel title="Your permissions" subtitle="Set by the Primary Host.">
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {data.permissions.map((permission) => (
                                <li key={permission.label}>
                                    <Pill
                                        tone={permission.allowed && permission.highlight ? 'success' : 'neutral'}
                                        className={permission.allowed ? undefined : 'font-normal'}
                                    >
                                        {permission.allowed ? permission.label : `Not allowed · ${permission.label}`}
                                    </Pill>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <div className="grid grid-cols-3 gap-4">
                        {data.stats.map((stat) => (
                            <StatCard key={stat.label} {...stat} />
                        ))}
                    </div>

                    <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                        <AttentionPanel items={data.attention} base={base} />
                        <ActivitiesPanel activities={data.activities} />
                    </div>
                </div>
            )}
        </PageState>
    );
}
