// Overview (/groups/:groupId) for the Primary Host of a public group: what needs them now (Coach activities to
// publish, slot boards, closed activities for the Feed, join requests), their team and activities.
// From getOverview() in overview.api.js (docs/api-overview.md section 4).

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatShortDay } from '../../../home/dates';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { ACTIVITY_STATES } from '../../components/activityStates';
import { getOverview } from '../../overview.api';

// What each public-group role can do (fixed text, not data).
const TEAM_ROLES = [
    {
        name: 'Co-Host',
        description: 'Helps you run the group: publishes activities, posts them to the Feed and manages slots. Can’t admit members.',
    },
    { name: 'Coach', description: 'Creates activities and gives feedback on each submission. No scores.' },
];

export default function PublicHostOverview() {
    const { group } = useOutletContext();
    const load = useCallback(() => getOverview(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    const base = `/groups/${group.id}`;

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the Overview">
            {data && (
                <div className="space-y-4">
                    <div className="grid grid-cols-4 gap-4">
                        {data.stats.map((stat) => (
                            <StatCard key={stat.label} {...stat} />
                        ))}
                    </div>

                    <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                        <AttentionPanel items={data.attention} base={base} />

                        <aside className="space-y-4">
                            <Panel title="Your team" subtitle="Public group roles · you assign them">
                                <dl className="mt-3 space-y-3">
                                    {TEAM_ROLES.map((role) => (
                                        <div key={role.name}>
                                            <dt className="text-sm font-semibold text-ink">
                                                {role.name}
                                                <span className="ml-2 text-xs font-normal text-muted">
                                                    {data.team.filter((person) => person.role === role.name).map((person) => person.name).join(', ') || 'Nobody yet'}
                                                </span>
                                            </dt>
                                            <dd className="text-xs text-muted">{role.description}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <Button to={`${base}/members`} variant="neutral" size="sm" className="mt-4">
                                    Assign Co-Host or Coach
                                </Button>
                            </Panel>

                            <ActivitiesPanel activities={data.activities} />
                        </aside>
                    </div>
                </div>
            )}
        </PageState>
    );
}

/** "Needs your attention": one row per open item with the button that handles it. */
export function AttentionPanel({ items, base }) {
    return (
        <Panel title="Needs your attention">
            {items.length > 0 ? (
                <ul className="mt-3">
                    {items.map((item) => (
                        <li key={item.id} className="grid grid-cols-[1fr_200px_auto] items-center gap-4 border-t border-divider py-3">
                            <span className="text-sm text-ink">{item.label}</span>
                            <span className="text-right text-xs text-muted">{item.status}</span>
                            <Button to={`${base}/${item.to}`} variant="neutral" size="sm">
                                {item.action}
                            </Button>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-3 text-sm text-muted">Nothing needs you right now.</p>
            )}
        </Panel>
    );
}

/** The latest activities with their state and slots. */
export function ActivitiesPanel({ activities }) {
    return (
        <Panel title="Activities">
            {activities.length > 0 ? (
                <ul className="mt-3 space-y-3">
                    {activities.map((activity) => (
                        <li key={activity.id}>
                            <p className="text-sm font-semibold text-ink">{activity.title}</p>
                            <p className="text-xs text-muted">
                                {ACTIVITY_STATES[activity.state]?.label} · due {formatShortDay(activity.due_at)} · {activity.taken} of{' '}
                                {activity.slot_count} slots
                            </p>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-3 text-sm text-muted">No activities yet.</p>
            )}
        </Panel>
    );
}
