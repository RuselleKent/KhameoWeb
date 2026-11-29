// FRONTEND ONLY: Activities tab for a Member of a private group (/groups/:groupId/activities).
// Sample data is at the bottom. No backend calls.

import { useParams } from 'react-router-dom';
import ActivityCard from '../../components/ActivityCard';

/** The activities of the Member's Unit. The same cards also show on their Overview. */
export default function UnitActivities() {
    return (
        <div>
            <h2 className="text-xl leading-tight text-ink">Your Unit’s activities</h2>
            <p className="mt-1 text-xs text-muted">BSIT 4-A and activities for all Units.</p>
            <UnitActivityCards className="mt-4 grid-cols-3" />
        </div>
    );
}

/**
 * The activity cards, also used on UnitMemberOverview.
 * Each button opens the activity (UnitActivityDetail), except "Results", which opens My progress.
 * `className` sets the grid columns, e.g. "grid-cols-2".
 */
export function UnitActivityCards({ className }) {
    const { groupId } = useParams();

    return (
        <div className={`grid gap-4 ${className ?? 'grid-cols-2'}`}>
            {UNIT_ACTIVITIES.map((activity) => (
                <ActivityCard
                    key={activity.id}
                    activity={activity}
                    action={{
                        ...activity.action,
                        // Most buttons open the activity; `opens` sends one somewhere else (e.g. My progress).
                        to: `/groups/${groupId}/${activity.action.opens ?? `activities/${activity.id}`}`,
                    }}
                />
            ))}
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data. Replace with the Member's activities from the backend.
// Same shape as ActivityCard expects, plus `action`: the button's label, look, and (optional) `opens`.
// ---------------------------------------------------------------------------

const UNIT_ACTIVITIES = [
    {
        id: 'solution-pitch',
        state: 'open',
        type: 'Guided · Visual',
        date: 'Due Oct 28',
        title: 'Solution pitch',
        subtitle: 'BSIT 4-A · 0 of 3 attempts used',
        done: 0,
        total: 3,
        progressText: 'Not started',
        action: { label: 'Open', variant: 'primary' },
    },
    {
        id: 'persuasive-outline',
        state: 'open',
        type: 'Guided · Memorized',
        date: 'Due Oct 28',
        title: 'Persuasive outline',
        subtitle: 'All Units · submitted Oct 26',
        done: 1,
        total: 1,
        progressText: 'Waiting for your Coach',
        action: { label: 'View' },
    },
    {
        id: 'practice-question-round',
        state: 'open',
        type: 'Practice question',
        date: 'Due Nov 4',
        title: 'Practice question round',
        subtitle: 'All Units · prompt shown when you start',
        done: 0,
        total: 1,
        progressText: 'Not started',
        action: { label: 'Start' },
    },
    {
        id: 'informative-speech',
        state: 'published',
        type: 'Guided · Visual',
        date: 'Oct 21',
        title: 'Informative speech',
        subtitle: 'Your Coach finalized it',
        done: 1,
        total: 1,
        progressText: 'Your score 81',
        action: { label: 'Results', opens: 'progress' },
    },
];