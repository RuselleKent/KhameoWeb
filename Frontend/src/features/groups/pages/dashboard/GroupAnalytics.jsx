// FRONTEND ONLY: Analytics page (/groups/:groupId/analytics). Sample data is at the bottom. No backend calls.

import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';

// Scores under this are shown in red in "Weakest factors".
const LOW_SCORE = 70;

// Text colour for each grading state and result.
const STATE_COLORS = {
    Published: 'text-success',
    Locked: 'text-[#B84A0F]',
    Open: 'text-success',
};
const RESULT_COLORS = {
    blocked: 'font-semibold text-danger',
    ready: 'font-semibold text-success',
    muted: 'text-muted',
};

/** Group-wide numbers for the Primary Host. Units are compared, never ranked. */
export default function GroupAnalytics() {
    const { stats, units, grading, factors, staff } = SAMPLE_ANALYTICS;

    return (
        <>
            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Group-wide view for the Primary Host. Units are compared side by side, never ranked against each other.
                All numbers use graded (submitted) scores only.
            </p>

            <div className="mt-4 grid grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <Panel
                title="Units at a glance"
                subtitle="Pillar averages per Unit. Unit avg = average of its members’ averages."
                className="mt-4"
            >
                <Table
                    columns={['Unit', 'Coach', 'Co-Host', 'Content', 'Delivery', 'Structure', 'Engagement', 'Unit avg', 'Completion']}
                    rows={units.map((unit) => [
                        `${unit.name} · ${unit.members}`,
                        unit.coach,
                        unit.coHost,
                        unit.content,
                        unit.delivery,
                        unit.structure,
                        unit.engagement,
                        unit.average,
                        `${unit.completion}%`,
                    ])}
                />
            </Panel>

            <Panel
                title="Grading and publishing"
                subtitle="Results can be published only when every submission has a submitted grade."
                className="mt-4"
            >
                <Table
                    columns={['Activity', 'Unit', 'State', 'Grades submitted', 'Results']}
                    rows={grading.map((row) => [
                        row.activity,
                        row.unit,
                        <span className={STATE_COLORS[row.state]}>{row.state}</span>,
                        row.grades,
                        <span className={RESULT_COLORS[row.resultTone]}>{row.result}</span>,
                    ])}
                />
            </Panel>

            <div className="mt-4 grid grid-cols-[1.6fr_1fr] items-start gap-4">
                <Panel title="Weakest factors" subtitle="Average factor score from graded submissions, lowest first.">
                    <Table
                        columns={['Factor', ...factors.units]}
                        rows={factors.rows.map((row) => [
                            row.factor,
                            ...row.scores.map((score) => (
                                <span className={cn('font-semibold', score < LOW_SCORE ? 'text-danger' : 'text-ink')}>
                                    {score}
                                </span>
                            )),
                        ])}
                    />
                </Panel>

                <Panel title="Staff grading" subtitle="Who submitted grades and how often they changed the AI draft.">
                    <Table
                        columns={['Staff', 'Grades', 'Changed AI']}
                        rows={staff.map((person) => [person.name, person.grades, `${person.changedAi}%`])}
                    />
                </Panel>
            </div>

            {/* FRONTEND ONLY: these screens aren't built yet. */}
            <div className="mt-4 flex justify-end gap-2">
                <Button variant="neutral" size="sm">
                    Member detail · BSIT 4-A
                </Button>
                <Button size="sm">Publish Unit leaderboards</Button>
            </div>
        </>
    );
}

/** Plain table with a header row. Cells can be text or small elements. */
function Table({ columns, rows }) {
    return (
        <table className="mt-3 w-full text-sm">
            <thead>
                <tr className="border-b border-divider text-left text-xs text-muted">
                    {columns.map((column) => (
                        <th key={column} className="py-2 pr-3 font-semibold">
                            {column}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((cells, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-divider last:border-b-0">
                        {cells.map((cell, cellIndex) => (
                            <td key={cellIndex} className="py-3 pr-3 text-ink">
                                {cell}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_ANALYTICS = {
    stats: [
        { label: 'Members', value: '28', note: '3 Units' },
        { label: 'Submissions', value: '91%', note: 'Last 3 activities' },
        { label: 'Grades submitted', value: '50 of 51', note: '1 missing · 1 result blocked' },
        { label: 'Group average', value: '80.6', note: 'Plain average of graded scores' },
    ],
    units: [
        {
            name: 'BSIT 4-A',
            members: 12,
            coach: 'Rina Villanueva',
            coHost: 'Alex Reyes',
            content: 82,
            delivery: 74,
            structure: 79,
            engagement: 82,
            average: 81.3,
            completion: 88,
        },
        {
            name: 'BSCS 4-B',
            members: 10,
            coach: 'Marco Dela Cruz',
            coHost: 'Alex Reyes',
            content: 78,
            delivery: 72,
            structure: 76,
            engagement: 80,
            average: 76.9,
            completion: 81,
        },
        {
            name: 'Speech Club Officers',
            members: 6,
            coach: 'Rina Villanueva',
            coHost: '— (request pending)',
            content: 86,
            delivery: 80,
            structure: 83,
            engagement: 85,
            average: 83.6,
            completion: 92,
        },
    ],
    grading: [
        {
            activity: 'Self-introduction speech',
            unit: 'BSIT 4-A',
            state: 'Published',
            grades: '11 of 11',
            result: 'Published Oct 14',
            resultTone: 'muted',
        },
        {
            activity: 'Informative speech',
            unit: 'BSIT 4-A',
            state: 'Published',
            grades: '12 of 12',
            result: 'Published Oct 22',
            resultTone: 'muted',
        },
        {
            activity: 'Solution pitch',
            unit: 'BSIT 4-A',
            state: 'Locked',
            grades: '11 of 12',
            result: 'Blocked · 1 grade missing',
            resultTone: 'blocked',
        },
        {
            activity: 'Solution pitch',
            unit: 'BSCS 4-B',
            state: 'Locked',
            grades: '10 of 10',
            result: 'Ready to publish',
            resultTone: 'ready',
        },
        {
            activity: 'Persuasive outline',
            unit: 'BSIT 4-A',
            state: 'Open',
            grades: '0 of 9 submitted',
            result: 'Grade after members submit',
            resultTone: 'muted',
        },
        {
            activity: 'Officer pitch drill',
            unit: 'Speech Club Officers',
            state: 'Published',
            grades: '6 of 6',
            result: 'Published Oct 20',
            resultTone: 'muted',
        },
    ],
    factors: {
        units: ['BSIT 4-A', 'BSCS 4-B', 'Officers'],
        rows: [
            { factor: 'Filler Word Density', scores: [62, 66, 74] },
            { factor: 'Overall Time Management', scores: [70, 78, 80] },
            { factor: 'Vocal Variety & Pitch Modulation', scores: [71, 73, 79] },
            { factor: 'Conclusion & Call-to-Action', scores: [76, 74, 84] },
        ],
    },
    staff: [
        { name: 'Rina Villanueva · Coach', grades: 34, changedAi: 41 },
        { name: 'Marco Dela Cruz · Coach', grades: 10, changedAi: 28 },
        { name: 'Alex Reyes · Co-Host', grades: 5, changedAi: 6 },
        { name: 'You · Primary Host', grades: 1, changedAi: 3 },
    ],
};