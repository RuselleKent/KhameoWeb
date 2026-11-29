// FRONTEND ONLY: "My progress" for a Member of a private group (/groups/:groupId/progress).
// Sample data is at the bottom. No backend calls.

import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

// Scores under this are shown in red.
const LOW_SCORE = 60;

// Text colour for each status in "My scores by activity".
const STATUS_COLORS = {
    published: 'text-success',
    grading: 'text-[#B84A0F]',
    open: 'text-muted',
};

const PILLARS = ['content', 'delivery', 'structure', 'engagement', 'custom'];

/** The Member's own scores in this group: averages, each activity's pillar scores, and what to work on. */
export default function UnitProgress() {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Your average is the plain average of your graded activities. You are ranked after 2 graded activities.
                Scores show only after results are published.
            </p>

            <Panel
                title="My scores by activity"
                subtitle="Your Coach’s submitted grades. Custom criteria are graded by hand, not by AI."
            >
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-y border-divider text-left text-xs text-muted">
                            <th className="py-2.5 font-normal">Activity</th>
                            <th className="w-24 py-2.5 font-normal">Content</th>
                            <th className="w-24 py-2.5 font-normal">Delivery</th>
                            <th className="w-24 py-2.5 font-normal">Structure</th>
                            <th className="w-28 py-2.5 font-normal">Engagement</th>
                            <th className="w-20 py-2.5 font-normal">Custom</th>
                            <th className="w-20 py-2.5 font-normal">Final</th>
                            <th className="w-40 py-2.5 font-normal">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {SAMPLE_SCORES.map((row) => (
                            <tr key={row.activity} className="border-b border-divider last:border-b-0">
                                <td className="py-3 text-ink">{row.activity}</td>
                                {PILLARS.map((pillar) => (
                                    <td key={pillar} className="py-3 text-ink tabular-nums">
                                        {row.scores?.[pillar] ?? (row.scores ? '—' : '')}
                                    </td>
                                ))}
                                <td className="py-3 font-semibold text-ink tabular-nums">{row.final ?? ''}</td>
                                <td className={cn('py-3 text-xs', STATUS_COLORS[row.status])}>{row.statusLabel}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Panel>

            <div className="grid grid-cols-[1fr_420px] items-start gap-4">
                <Panel title="My weakest factors" subtitle="From your 2 graded activities.">
                    <table className="mt-3 w-full text-sm">
                        <thead>
                            <tr className="border-y border-divider text-left text-xs text-muted">
                                <th className="py-2.5 font-normal">Factor</th>
                                <th className="w-20 py-2.5 font-normal">Score</th>
                            </tr>
                        </thead>
                        <tbody>
                            {SAMPLE_FACTORS.map((factor) => (
                                <tr key={factor.name} className="border-b border-divider last:border-b-0">
                                    <td className="py-3 text-ink">{factor.name}</td>
                                    <td
                                        className={cn(
                                            'py-3 font-semibold tabular-nums',
                                            factor.score < LOW_SCORE ? 'text-danger' : 'text-ink',
                                        )}
                                    >
                                        {factor.score}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>

                <Panel title="Practice in Solo" subtitle="Work on your weakest factors before the next activity.">
                    {/* Solo Practice isn't built yet; this opens its placeholder page. */}
                    <Button to="/practice" size="sm" className="mt-3">
                        Start a Solo session
                    </Button>
                </Panel>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_STATS = [
    { label: 'My average', value: '81.0', note: '#6 of 11 in BSIT 4-A' },
    { label: 'Graded', value: '2 of 4', note: 'Solution pitch is being graded' },
    { label: 'Strongest pillar', value: 'Engagement', note: '82' },
    { label: 'Work on', value: 'Delivery', note: '74' },
];

// `scores` is missing until the activity is graded; a missing pillar (e.g. no Custom criteria) shows "—".
const SAMPLE_SCORES = [
    {
        activity: 'Self-introduction speech · Oct 14',
        scores: { content: 80, delivery: 72, structure: 78, engagement: 81 },
        final: 79,
        status: 'published',
        statusLabel: 'Published',
    },
    {
        activity: 'Informative speech · Oct 22',
        scores: { content: 84, delivery: 76, structure: 80, engagement: 83 },
        final: 83,
        status: 'published',
        statusLabel: 'Published',
    },
    {
        activity: 'Solution pitch · Oct 28',
        scores: {},
        final: '—',
        status: 'grading',
        statusLabel: 'Locked · being graded',
    },
    {
        activity: 'Persuasive outline · due Oct 28',
        status: 'open',
        statusLabel: 'Open · submitted',
    },
];

const SAMPLE_FACTORS = [
    { name: 'Filler Word Density', score: 58 },
    { name: 'Vocal Variety & Pitch Modulation', score: 70 },
    { name: 'Overall Time Management', score: 72 },
];