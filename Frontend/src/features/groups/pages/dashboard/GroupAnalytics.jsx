// Analytics (/groups/:groupId/analytics) for the staff of a private group: the Primary Host sees the whole
// group, a Co-Host or Coach their Units. From getAnalytics() in overview.api.js (docs/api-overview.md section 3).
// Units are compared side by side, never ranked. Only graded scores count.

import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { getAnalytics, publishReadyResults } from '../../overview.api';

// Scores under this are shown in red in "Weakest factors".
const LOW_SCORE = 70;

const PILLARS = ['content', 'delivery', 'structure', 'engagement'];

// How each grading result reads, and its colour.
const RESULTS = {
    published: { text: (row) => `Published ${row.published_at ? formatShortDay(row.published_at) : ''}`, className: 'text-muted' },
    ready: { text: () => 'Ready to publish', className: 'font-semibold text-success' },
    blocked: { text: (row) => `Blocked · ${row.submitted - row.graded} grade${row.submitted - row.graded === 1 ? '' : 's'} missing`, className: 'font-semibold text-danger' },
    waiting: { text: () => 'Grade after members submit', className: 'text-muted' },
};
const STATE_COLORS = { Published: 'text-success', Locked: 'text-[#B84A0F]', Open: 'text-success' };

export default function GroupAnalytics() {
    const { group } = useOutletContext();
    const load = useCallback(() => getAnalytics(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the analytics">
            {data && <AnalyticsView group={group} data={data} reload={reload} />}
        </PageState>
    );
}

function AnalyticsView({ group, data, reload }) {
    const isPrimary = group.role === 'host';
    const [confirming, setConfirming] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [notice, setNotice] = useState('');
    const ready = data.grading.filter((row) => row.result === 'ready').length;

    async function publish() {
        setPublishing(true);
        try {
            const { published } = await publishReadyResults(group.id);
            setNotice(`Published ${published} Unit result${published === 1 ? '' : 's'}. Members can see their scores.`);
            reload();
        } catch {
            setNotice('Couldn’t publish the results. Try again.');
        } finally {
            setPublishing(false);
            setConfirming(false);
        }
    }

    return (
        <>
            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                {isPrimary ? 'Group-wide view for the Primary Host.' : 'Your Units only.'} Units are compared side by side,
                never ranked against each other. All numbers use graded scores only.
            </p>
            {notice && <p className="mt-3 rounded-xl bg-success-soft px-4 py-3 text-xs text-success">{notice}</p>}

            <div className="mt-4 grid grid-cols-4 gap-4">
                {data.stats.map((stat) => (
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
                    empty="No Units yet."
                    rows={data.units.map((unit) => [
                        `${unit.name} · ${unit.members}`,
                        unit.coach,
                        unit.co_host,
                        ...PILLARS.map((pillar) => unit[pillar] ?? '—'),
                        <strong key="avg">{unit.average ?? '—'}</strong>,
                        unit.completion === null ? '—' : `${unit.completion}%`,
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
                    empty="No activity has opened yet."
                    rows={data.grading.map((row) => [
                        row.activity,
                        row.unit,
                        <span key="state" className={STATE_COLORS[row.state]}>
                            {row.state}
                        </span>,
                        row.result === 'waiting' ? `${row.submitted} of ${row.expected} submitted` : `${row.graded} of ${row.submitted}`,
                        <span key="result" className={RESULTS[row.result].className}>
                            {RESULTS[row.result].text(row)}
                        </span>,
                    ])}
                />
            </Panel>

            <div className="mt-4 grid grid-cols-[1.6fr_1fr] items-start gap-4">
                <Panel title="Weakest factors" subtitle="Average factor score from graded submissions, lowest first.">
                    <Table
                        columns={['Factor', ...data.factors.units]}
                        empty="No graded submissions yet."
                        rows={data.factors.rows.map((row) => [
                            row.factor,
                            ...row.scores.map((score, index) => (
                                <span
                                    key={index}
                                    className={cn('font-semibold', score !== null && score < LOW_SCORE ? 'text-danger' : 'text-ink')}
                                >
                                    {score ?? '—'}
                                </span>
                            )),
                        ])}
                    />
                </Panel>

                <Panel title="Staff grading" subtitle="Who submitted grades and how often they changed the AI draft.">
                    <Table
                        columns={['Staff', 'Grades', 'Changed AI']}
                        empty="No grades yet."
                        rows={data.staff.map((person) => [person.name, person.grades, `${person.changed_ai}%`])}
                    />
                </Panel>
            </div>

            {isPrimary && (
                <div className="mt-4 flex justify-end gap-2">
                    <Button to={`/groups/${group.id}/units`} variant="neutral" size="sm">
                        Open Units
                    </Button>
                    <Button size="sm" disabled={ready === 0} onClick={() => setConfirming(true)}>
                        {ready ? `Publish ${ready} ready result${ready === 1 ? '' : 's'}` : 'No results ready to publish'}
                    </Button>
                </div>
            )}

            <ConfirmDialog
                open={confirming}
                title={`Publish ${ready} Unit result${ready === 1 ? '' : 's'}?`}
                confirmLabel="Publish"
                variant="primary"
                loading={publishing}
                loadingText="Publishing…"
                onConfirm={publish}
                onCancel={() => setConfirming(false)}
            >
                Every submission in these is graded. Members see their final scores and the Unit leaderboards update.
            </ConfirmDialog>
        </>
    );
}

/** Plain table with a header row. Cells can be text or small elements. */
function Table({ columns, rows, empty }) {
    if (rows.length === 0) return <p className="mt-3 text-sm text-muted">{empty}</p>;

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
