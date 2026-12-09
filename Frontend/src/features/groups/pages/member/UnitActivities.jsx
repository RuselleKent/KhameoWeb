// Activities (/groups/:groupId/activities) for a Member of a private group: their Unit's activities with their
// own status, from getActivities() in activities.api.js (the Member's version, docs/api-member-unit.md).

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import useLoad from '../../../settings/useLoad';
import { getActivities } from '../../activities.api';
import ActivityCard from '../../components/ActivityCard';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import { activityDateLine } from '../../components/activityStates';

/** Every activity of the Member's Unit. The same cards also show on their Overview. */
export default function UnitActivities() {
    const { group } = useOutletContext();
    const load = useCallback(() => getActivities(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="your activities">
            {data && (
                <div>
                    <h2 className="text-xl leading-tight text-ink">Your Unit’s activities</h2>
                    <p className="mt-1 text-xs text-muted">{data.unit.name} · newest first.</p>
                    <UnitActivityCards groupId={group.id} activities={data.activities} className="mt-4 grid-cols-3" />
                </div>
            )}
        </PageState>
    );
}

// What the card says for each of the Member's statuses.
const STATUS = {
    upcoming: { text: 'Not open yet', button: { label: 'View', variant: 'neutral' } },
    not_started: { text: 'Not started', button: { label: 'Open', variant: 'primary' } },
    submitted: { text: 'Submitted · being graded', button: { label: 'View', variant: 'neutral' } },
    graded: { text: 'Results are out', button: { label: 'Results', variant: 'neutral', opens: 'progress' } },
    missed: { text: 'Missed · locked at the deadline', button: { label: 'View', variant: 'neutral' } },
};

/**
 * The Member's activity cards, also used on UnitMemberOverview. `activities` are MemberCards
 * (memberUnit.api.js). Each button opens the activity, except "Results", which opens My progress.
 */
export function UnitActivityCards({ groupId, activities, className }) {
    if (activities.length === 0) {
        return (
            <Panel className="mt-4 py-10 text-center">
                <p className="text-sm text-muted">No activities for your Unit yet. They show up here when your hosts publish them.</p>
            </Panel>
        );
    }

    return (
        <div className={`grid gap-4 ${className ?? 'grid-cols-2'}`}>
            {activities.map((activity) => {
                const status = STATUS[activity.my_status];
                const done = activity.my_status === 'submitted' || activity.my_status === 'graded';

                return (
                    <ActivityCard
                        key={activity.id}
                        activity={{
                            ...activity,
                            date: activityDateLine(activity),
                            subtitle:
                                activity.my_status === 'graded'
                                    ? `Your score · ${activity.my_score}`
                                    : `Up to ${activity.attempts} ${activity.attempts === 1 ? 'take' : 'takes'}`,
                            done: done ? 1 : 0,
                            total: 1,
                            progressText: status.text,
                        }}
                        action={{
                            label: status.button.label,
                            variant: status.button.variant,
                            to: `/groups/${groupId}/${status.button.opens ?? `activities/${activity.id}`}`,
                        }}
                    />
                );
            })}
        </div>
    );
}
