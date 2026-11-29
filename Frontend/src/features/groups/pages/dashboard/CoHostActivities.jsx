// FRONTEND ONLY: Activities page for a Co-Host (/groups/:groupId/activities). Sample data is at the bottom. No backend calls.

import { useParams } from 'react-router-dom';
import ActivityCard from '../../components/ActivityCard';

/**
 * Activities in the Co-Host's Units: ones they created and ones for all Units.
 * Their own activities are published right away (no Primary Host approval).
 */
export default function CoHostActivities() {
    const { groupId } = useParams();

    return (
        <div className="space-y-4">
            {/* FRONTEND ONLY: sample notice. Later this shows after the Co-Host publishes an activity. */}
            <p className="rounded-xl bg-accent-soft px-4 py-3 text-xs text-[#B84A0F]">
                {LAST_PUBLISHED.title} is published to {LAST_PUBLISHED.unit} ({LAST_PUBLISHED.members} members).
                Members were notified.
            </p>

            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_ACTIVITIES.map((activity) => (
                    <ActivityCard
                        key={activity.id}
                        activity={activity}
                        editTo={`/groups/${groupId}/activities/new`}
                    />
                ))}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const LAST_PUBLISHED = { title: 'Solution pitch', unit: 'BSIT 4-A', members: 12 };

// Same shape as ActivityCard expects: state, type, date, title, subtitle, done/total, progressText.
const SAMPLE_ACTIVITIES = [
    {
        id: 1,
        state: 'scheduled',
        type: 'Guided · Visual',
        date: 'Opens Nov 9, 7:00 AM · locks Nov 13, 11:59 PM',
        title: 'Persuasive speech · Round 2',
        subtitle: 'BSIT 4-A · created by you · published right away',
        done: 0,
        total: 22,
        progressText: 'Not open yet · 22 members',
    },
    {
        id: 2,
        state: 'open',
        type: 'Guided · Visual',
        date: 'Due Oct 28',
        title: 'Solution pitch',
        subtitle: 'BSIT 4-A · created by you · published right away',
        done: 0,
        total: 12,
        progressText: '0 of 12 submitted',
    },
    {
        id: 3,
        state: 'open',
        type: 'Guided · Memorized',
        date: 'Due Oct 28',
        title: 'Persuasive outline',
        subtitle: 'All your Units',
        done: 11,
        total: 22,
        progressText: '11 of 22 submitted',
    },
    {
        id: 4,
        state: 'open',
        type: 'Practice question',
        date: 'Due Nov 4',
        title: 'Practice question round',
        subtitle: 'All your Units',
        done: 4,
        total: 22,
        progressText: '4 of 22 submitted',
    },
    {
        id: 5,
        state: 'published',
        type: 'Guided · Visual',
        date: 'Oct 21',
        title: 'Informative speech',
        subtitle: 'Results published',
        done: 22,
        total: 22,
        progressText: '22 of 22 · results out',
    },
];