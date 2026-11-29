// FRONTEND ONLY: Analytics tab for the Primary Host of a public group (/groups/:groupId/analytics).
// Sample data is at the bottom. Public groups have no scores, so this counts slots, submissions and reactions.

import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

/** How active the group is, overall and per activity. */
export default function PublicHostAnalytics() {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <Panel title="By activity">
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-y border-divider text-left text-xs text-muted">
                            <th className="py-2.5 font-normal">Activity</th>
                            <th className="w-32 py-2.5 font-normal">Slots</th>
                            <th className="w-32 py-2.5 font-normal">Submitted</th>
                            <th className="w-32 py-2.5 font-normal">Reactions</th>
                            <th className="w-36 py-2.5 font-normal">Coach feedback</th>
                        </tr>
                    </thead>
                    <tbody>
                        {SAMPLE_ACTIVITIES.map((row) => (
                            <tr key={row.activity} className="border-b border-divider last:border-b-0">
                                <td className="py-3 text-ink">{row.activity}</td>
                                <td className="py-3 text-ink tabular-nums">{row.slots}</td>
                                <td className="py-3 text-ink tabular-nums">{row.submitted}</td>
                                <td className="py-3 font-semibold text-ink tabular-nums">{row.reactions}</td>
                                <td className="py-3 text-success tabular-nums">{row.feedback}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Panel>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_STATS = [
    { label: 'Active members', value: '64 of 248', note: 'Took a slot this month' },
    { label: 'Slots filled', value: '92%', note: 'Last 4 activities' },
    { label: 'Coach feedback given', value: '94%', note: 'Of submissions' },
    { label: 'Waitlist', value: 3, note: 'Storytelling Night' },
];

const SAMPLE_ACTIVITIES = [
    { activity: 'Storytelling Night', slots: '12 of 12', submitted: 11, reactions: 34, feedback: '10 of 10' },
    { activity: 'Impromptu Monday · Oct 19', slots: '12 of 12', submitted: 12, reactions: 28, feedback: '12 of 12' },
    { activity: 'Persuasive minute', slots: '10 of 12', submitted: 9, reactions: 19, feedback: '9 of 9' },
    { activity: 'Two truths and a talk', slots: '12 of 12', submitted: 10, reactions: 22, feedback: '10 of 10' },
];