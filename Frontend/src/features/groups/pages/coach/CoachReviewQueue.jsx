// FRONTEND ONLY: a Coach's first tab, the Review queue (/groups/:groupId). Sample data is at the bottom.
// No backend calls. "Review" opens EvaluateSubmission (only Joel Mercado has sample data).

import { useState } from 'react';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

/**
 * Submissions waiting for this Coach, only from the Units the Primary Host assigned to them.
 * Right side: members who need attention and the Coach's activities.
 */
export default function CoachReviewQueue() {
    const [unit, setUnit] = useState('all');
    const queue = SAMPLE_QUEUE.filter((item) => unit === 'all' || item.unitId === unit);

    // "All my Units · 7", "BSIT 4-A · 5", ... counted from the queue.
    const unitFilters = [
        { id: 'all', label: 'All my Units', count: SAMPLE_QUEUE.length },
        ...YOUR_UNITS.map((item) => ({
            ...item,
            count: SAMPLE_QUEUE.filter((entry) => entry.unitId === item.id).length,
        })),
    ];

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-[1fr_360px] items-start gap-4">
                <Panel title="Review queue" subtitle="AI drafts are visible only to coaches until you finalize.">
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink">Your Units</span>
                        {unitFilters.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={unit === item.id}
                                onClick={() => setUnit(item.id)}
                                className={cn(
                                    'h-7 rounded-full px-2.5 text-xs font-semibold transition-colors',
                                    unit === item.id ? 'bg-brand text-white' : 'bg-canvas text-ink hover:bg-divider',
                                )}
                            >
                                {item.label} · {item.count}
                            </button>
                        ))}
                        <span className="text-xs text-muted">
                            You only see submissions from Units the Primary Host assigned to you.
                        </span>
                    </div>

                    <table className="mt-3 w-full text-sm">
                        <thead>
                            <tr className="border-b border-divider text-left text-xs text-muted">
                                <th className="py-2.5 font-normal">Member</th>
                                <th className="py-2.5 font-normal">Activity</th>
                                <th className="py-2.5 font-normal">Submitted</th>
                                <th className="py-2.5 font-normal">AI draft</th>
                                <th className="py-2.5 font-normal">Flag</th>
                                <th className="py-2.5">
                                    <span className="sr-only">Action</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {queue.map((item) => (
                                <tr key={item.id} className="border-b border-divider last:border-b-0">
                                    <td className="py-3 text-ink">{item.member}</td>
                                    <td className="py-3 text-ink">
                                        {item.activity} · {item.unitName}
                                    </td>
                                    <td className="py-3 text-ink">{item.submitted}</td>
                                    <td className="py-3 font-semibold text-ink tabular-nums">{item.aiDraft ?? '–'}</td>
                                    <td className="py-3 text-danger">{item.flag}</td>
                                    <td className="py-3 text-right">
                                        {/* Relative link: /groups/:groupId/review/:submissionId */}
                                        <Button to={`review/${item.id}`} variant="neutral" size="sm">
                                            Review
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>

                <aside className="space-y-4">
                    <Panel title="Needs attention">
                        <ul className="mt-3 space-y-3">
                            {SAMPLE_ATTENTION.map((person) => (
                                <li key={person.name} className="flex items-center gap-3">
                                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                                        {person.name
                                            .split(' ')
                                            .map((part) => part[0])
                                            .join('')}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-ink">{person.name}</p>
                                        <p className="text-xs text-muted">{person.reason}</p>
                                    </div>
                                    {/* Relative link: /groups/:groupId/members */}
                                    <Button to="members" variant="neutral" size="sm">
                                        Open
                                    </Button>
                                </li>
                            ))}
                        </ul>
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
                        <Button to="analytics" variant="ghostBrand" size="sm" className="mt-4 bg-brand-soft">
                            Open class analytics
                        </Button>
                    </Panel>
                </aside>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

// The Units the Primary Host assigned to this Coach.
const YOUR_UNITS = [
    { id: 'bsit-4a', label: 'BSIT 4-A' },
    { id: 'officers', label: 'Officers' },
];

const SAMPLE_STATS = [
    { label: 'To review', value: 7, note: 'Oldest from Oct 21', highlight: true },
    { label: 'Submitted', value: '38 of 42', note: 'Across 3 activities' },
    { label: 'Class average', value: 74, note: 'Finalized scores only' },
    { label: 'Finalized this week', value: 16, note: 'By you' },
];

// `aiDraft` is null when the AI evaluation failed.
const SAMPLE_QUEUE = [
    {
        id: 1,
        member: 'Joel Mercado',
        activity: 'Informative speech',
        unitId: 'bsit-4a',
        unitName: 'BSIT 4-A',
        submitted: 'Oct 22',
        aiDraft: 71,
        flag: 'Late −10',
    },
    {
        id: 2,
        member: 'Sam Ortega',
        activity: 'Informative speech',
        unitId: 'bsit-4a',
        unitName: 'BSIT 4-A',
        submitted: 'Oct 21',
        aiDraft: null,
        flag: 'AI failed · retry',
    },
    {
        id: 3,
        member: 'Ella Ramos',
        activity: 'Persuasive outline',
        unitId: 'officers',
        unitName: 'Officers',
        submitted: 'Oct 24',
        aiDraft: 69,
    },
    {
        id: 4,
        member: 'Jane Cruz',
        activity: 'Solution pitch',
        unitId: 'bsit-4a',
        unitName: 'BSIT 4-A',
        submitted: 'Oct 25',
        aiDraft: 78,
    },
    {
        id: 5,
        member: 'Leo Tan',
        activity: 'Solution pitch',
        unitId: 'bsit-4a',
        unitName: 'BSIT 4-A',
        submitted: 'Oct 25',
        aiDraft: 82,
    },
    {
        id: 6,
        member: 'Dana Lee',
        activity: 'Persuasive outline',
        unitId: 'officers',
        unitName: 'Officers',
        submitted: 'Oct 25',
        aiDraft: 88,
    },
    {
        id: 7,
        member: 'Lara Cruz',
        activity: 'Solution pitch',
        unitId: 'bsit-4a',
        unitName: 'BSIT 4-A',
        submitted: 'Oct 26',
        aiDraft: 75,
    },
];

const SAMPLE_ATTENTION = [
    { name: 'Joel Mercado', reason: '2 missing submissions' },
    { name: 'Ana Reyes', reason: 'Engagement down 3 attempts in a row' },
];

const SAMPLE_ACTIVITIES = [
    { title: 'Solution pitch', summary: 'Due Oct 28 · 11 of 12 submitted · 8 finalized' },
    { title: 'Persuasive outline', summary: 'Due Oct 29 · 14 of 18 submitted' },
    { title: 'Informative speech', summary: 'Closed Oct 23 · 13 of 18 · 3 to review' },
];