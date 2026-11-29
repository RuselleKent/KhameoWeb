// FRONTEND ONLY: Overview for a Co-Host of a public group (/groups/:groupId). Sample data is at the bottom.
// BACKEND: replace each SAMPLE_ constant with the matching data from the API; the page only reads these fields.
// The permissions come from the Primary Host's settings (Settings / Access & activity).

import { useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import StatCard from '../../components/StatCard';

/** What the Co-Host may do, a few numbers, and what needs them now. */
export default function PublicCohostOverview() {
    const { groupId } = useParams();
    const base = `/groups/${groupId}`;

    return (
        <div className="space-y-4">
            <Panel title="Your permissions" subtitle="Set by the Primary Host.">
                <ul className="mt-3 flex flex-wrap gap-2">
                    {SAMPLE_PERMISSIONS.map((permission) => (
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
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <Panel title="Needs your attention">
                <ul className="mt-3">
                    {SAMPLE_ATTENTION.map((item) => (
                        <li
                            key={item.id}
                            className="grid grid-cols-[1fr_220px_auto] items-center gap-4 border-t border-divider py-3"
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
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

// `allowed: false` shows as "Not allowed · …". `highlight` makes an allowed one green.
const SAMPLE_PERMISSIONS = [
    { label: 'Manage slots and waitlist', allowed: true, highlight: true },
    { label: 'Publish Coach Questions', allowed: true, highlight: true },
    { label: 'React to submissions', allowed: true },
    { label: 'Admit members', allowed: false },
    { label: 'Change roles', allowed: false },
    { label: 'Group settings', allowed: false },
];

const SAMPLE_STATS = [
    { label: 'Submissions', value: '10 ready', note: 'Waiting to publish', highlight: true },
    { label: 'Storytelling Night', value: '12 of 12', note: '3 on waitlist' },
    { label: 'To publish', value: 1, note: 'Question from your Coach' },
];

// `to` is the page the button opens, added to /groups/:groupId.
const SAMPLE_ATTENTION = [
    {
        id: 'slot-board',
        label: 'Storytelling Night · slot #11 has no attempt',
        status: 'Waitlist: Carla Diaz',
        action: 'Open slot board',
        to: 'activities/storytelling-night/slots',
    },
    {
        id: 'coach-question',
        label: 'Impromptu Monday · Question from your Coach',
        status: 'Question from your Coach',
        action: 'Review and publish',
        to: 'activities/impromptu-monday/review',
    },
];