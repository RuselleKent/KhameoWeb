// FRONTEND ONLY: Overview for the Primary Host of a public group (/groups/:groupId). Sample data is at the bottom.
// BACKEND: replace each SAMPLE_ constant with the matching data from the API; the page only reads these fields.

import { useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

/** What needs the Primary Host now: slots, join requests, the Coach's questions, plus their team and activities. */
export default function PublicHostOverview() {
    const { groupId } = useParams();
    const base = `/groups/${groupId}`;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                <Panel title="Needs your attention">
                    <ul className="mt-3">
                        {SAMPLE_ATTENTION.map((item) => (
                            <li
                                key={item.id}
                                className="grid grid-cols-[1fr_200px_auto] items-center gap-4 border-t border-divider py-3"
                            >
                                <span className="text-sm text-ink">{item.label}</span>
                                <span className="text-right text-xs text-muted">{item.status}</span>
                                <Button to={`${base}/${item.to}`} variant="neutral" size="sm">
                                    {item.action}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </Panel>

                <aside className="space-y-4">
                    <Panel title="Your team" subtitle="Public group roles · you assign them">
                        <dl className="mt-3 space-y-3">
                            {TEAM_ROLES.map((role) => (
                                <div key={role.name}>
                                    <dt className="text-sm font-semibold text-ink">{role.name}</dt>
                                    <dd className="text-xs text-muted">{role.description}</dd>
                                </div>
                            ))}
                        </dl>
                        {/* New people come in through join requests; the Primary Host admits them, then assigns roles. */}
                        <Button to={`${base}/members/requests`} variant="neutral" size="sm" className="mt-4">
                            Assign Co-Host or Coach
                        </Button>
                    </Panel>

                    <Panel title="Activities">
                        <ul className="mt-3 space-y-3">
                            {SAMPLE_ACTIVITIES.map((activity) => (
                                <li key={activity.title}>
                                    <p className="text-sm font-semibold text-ink">{activity.title}</p>
                                    <p className="text-xs text-muted">{activity.summary}</p>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                </aside>
            </div>
        </div>
    );
}

// What each public-group role can do (fixed text, not data).
const TEAM_ROLES = [
    {
        name: 'Co-Host',
        description:
            'Helps you run the group: publishes activities once every submission is ready and manages slots. ' +
            'Can’t admit members.',
    },
    { name: 'Coach', description: 'Creates activities and gives feedback on each submission. No scores.' },
];

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_STATS = [
    { label: 'Members', value: 248, note: '+12 this week' },
    { label: 'Join requests', value: 5, note: 'Waiting for approval', highlight: true },
    { label: 'Storytelling Night', value: '12 of 12', note: 'Slots full · 3 on waitlist' },
    { label: 'Invite link', value: '1 link', note: 'Only you can share it', highlight: true },
];

// `to` is the page the button opens, added to /groups/:groupId.
const SAMPLE_ATTENTION = [
    {
        id: 'coach-question',
        label: 'Impromptu Monday · Question from your Coach',
        status: '12 slots · Nov 2',
        action: 'Review and publish',
        to: 'activities/impromptu-monday/review',
    },
    {
        id: 'slot-board',
        label: 'Storytelling Night · slot board',
        status: '12 of 12 · 3 waiting',
        action: 'Open slot board',
        to: 'activities/storytelling-night/slots',
    },
    {
        id: 'join-requests',
        label: 'Join requests',
        status: '5 waiting',
        action: 'Review requests',
        to: 'members/requests',
    },
    {
        id: 'feed',
        label: 'Storytelling Night in the Feed',
        status: '10 submissions · 212 reactions',
        action: 'Open Feed',
        to: 'feed',
    },
];

const SAMPLE_ACTIVITIES = [
    { title: 'Storytelling Night', summary: 'Due Oct 30 · 12 of 12 slots' },
    { title: 'Impromptu Monday', summary: 'Ready to publish · Nov 2' },
    { title: 'Persuasive minute', summary: 'Closed · posted in the Feed' },
];