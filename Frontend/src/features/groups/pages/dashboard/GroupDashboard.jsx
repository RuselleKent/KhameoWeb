// FRONTEND ONLY: Overview page (/groups/:groupId). Sample data is at the bottom. No backend calls.

import { Link } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import StatCard from '../../components/StatCard';

/** The group's numbers, what needs attention, and recent changes. */
export default function GroupDashboard() {
    return (
        <>
            <div className="grid grid-cols-5 gap-4">
                {SAMPLE_OVERVIEW.stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="mt-4 grid grid-cols-[1.6fr_1fr] items-start gap-4">
                <Panel
                    title="Needs your attention"
                    subtitle="Open items across members, Units, activities and announcements."
                >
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
                            {SAMPLE_OVERVIEW.attention.map((item) => (
                                <tr key={item.id} className="border-b border-divider last:border-b-0">
                                    <td className="py-2.5 font-semibold text-ink">{item.label}</td>
                                    <td className="py-2.5">
                                        <Pill tone={item.tone}>{item.count}</Pill>
                                    </td>
                                    <td className="py-2.5 text-right">
                                        {/* FRONTEND ONLY: the action screens aren't built yet. */}
                                        <Button variant="neutral" size="sm">
                                            {item.action}
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>

                <Panel title="Recent changes" subtitle="Recorded with actor and time.">
                    <Link to="settings" className="mt-1 inline-block text-xs font-semibold text-[#B84A0F] underline">
                        Open full history →
                    </Link>

                    <ul className="mt-3">
                        {SAMPLE_OVERVIEW.changes.map((change) => (
                            <li
                                key={change.id}
                                className="flex items-center justify-between gap-4 border-b border-divider py-2.5 text-xs last:border-b-0"
                            >
                                <span className="text-ink">{change.text}</span>
                                <span className="shrink-0 text-muted">{change.when}</span>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>
        </>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_OVERVIEW = {
    stats: [
        { label: 'Overall members', value: 28 },
        { label: 'Units', value: 3, highlight: true },
        { label: 'Co-Hosts', value: 1 },
        { label: 'Coaches', value: 2 },
        { label: 'Active activities', value: 3 },
    ],
    attention: [
        { id: 'requests', label: 'Primary-group requests', count: '2', tone: 'warning', action: 'Review' },
        { id: 'evaluations', label: 'Evaluations pending', count: '19 waiting', tone: 'warning', action: 'Review' },
        { id: 'failed-ai', label: 'Failed AI evaluations', count: '1 failed', tone: 'danger', action: 'Retry' },
        {
            id: 'coach-activities',
            label: 'Coach activities to approve',
            count: '1 from Coach Rina',
            tone: 'danger',
            action: 'Review',
        },
        { id: 'overdue', label: 'Overdue submissions', count: '4 members', tone: 'danger', action: 'View' },
        {
            id: 'leaderboards',
            label: 'Unit leaderboards ready to publish',
            count: '2 activities',
            tone: 'success',
            action: 'Publish',
        },
    ],
    changes: [
        { id: 1, text: 'Alex Reyes published an announcement', when: 'Today' },
        { id: 2, text: 'Ben Lim suspended by Jane Cruz', when: 'Yesterday' },
        { id: 3, text: 'Deadline moved on Persuasive outline', when: 'Oct 24' },
        { id: 4, text: 'Rina Villanueva finalized 3 evaluations', when: 'Oct 24' },
        { id: 5, text: 'Practice question round results ready', when: 'Oct 15' },
        { id: 6, text: 'Panel Q&A mock cancelled', when: 'Oct 14' },
    ],
};