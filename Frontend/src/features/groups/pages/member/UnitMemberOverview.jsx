// FRONTEND ONLY: Overview for a Member of a private group (/groups/:groupId). Sample data is at the bottom.
// No backend calls; "Leave group" only goes back to Groups.

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import StatCard from '../../components/StatCard';
import { UnitActivityCards } from './UnitActivities';

/**
 * A private group's Member sees their Unit: what's assigned, their rank, the Coach's latest feedback,
 * what's coming up and the announcements.
 */
export default function UnitMemberOverview() {
    const { groupId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const yourName = user?.display_name || user?.name || 'You';
    const [confirmLeave, setConfirmLeave] = useState(false);
    const base = `/groups/${groupId}`;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-brand-soft px-4 py-2.5">
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">
                    Your Unit · {YOUR_UNIT.name}
                </span>
                <span className="flex-1 text-xs text-brand-dark">
                    Joined with Unit code {YOUR_UNIT.code} · {YOUR_UNIT.members} members · Coach assigned
                </span>
                <button
                    type="button"
                    onClick={() => setConfirmLeave(true)}
                    className="h-8 rounded-lg bg-[#FBE4E2] px-3 text-xs font-semibold text-danger hover:bg-[#F7D3CF]"
                >
                    Leave group
                </button>
                <Button
                    to={`${base}/progress`}
                    variant="ghostBrand"
                    size="sm"
                    className="h-8! bg-accent-soft! text-[#B84A0F]!"
                >
                    My progress
                </Button>
            </div>

            <p className="flex items-center gap-2 rounded-xl border border-divider bg-white px-4 py-2.5 text-xs text-brand-dark">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                Synced with {YOUR_UNIT.name} · new activities, scores, leaderboard and announcements appear here and on
                your Home as soon as they change.
            </p>

            <div className="grid grid-cols-4 gap-4">
                {SAMPLE_STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-[1fr_360px] items-start gap-4">
                <UnitActivityCards className="grid-cols-2" />

                <aside className="space-y-4">
                    <Panel
                        title={`${YOUR_UNIT.name} leaderboard`}
                        action={<span className="text-xs text-muted">Average of all scores</span>}
                    >
                        <ol className="mt-3">
                            {SAMPLE_LEADERBOARD.map((row) => (
                                <li
                                    key={row.rank}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm',
                                        row.you && 'bg-accent-soft font-semibold',
                                    )}
                                >
                                    <span className="w-4 text-xs font-semibold text-accent">{row.rank}</span>
                                    <span className="flex-1 text-ink">{row.you ? `${yourName} · you` : row.name}</span>
                                    <span className="font-semibold text-ink tabular-nums">{row.score}</span>
                                </li>
                            ))}
                        </ol>
                        <Button to={`${base}/leaderboard`} variant="neutral" size="sm" className="mt-3">
                            Open leaderboard
                        </Button>
                    </Panel>

                    <Panel
                        title="Latest from your Coach"
                        action={<span className="text-xs text-muted">{COACH_FEEDBACK.activity}</span>}
                    >
                        <p className="mt-2 text-sm text-ink">“{COACH_FEEDBACK.text}”</p>
                        <Button to={`${base}/progress`} variant="ghostBrand" size="sm" className="mt-3 bg-brand-soft">
                            See my progress
                        </Button>
                    </Panel>

                    <Panel title="Coming up">
                        <ul className="mt-3 space-y-2">
                            {SAMPLE_COMING_UP.map((item) => (
                                <li key={item.title} className="flex items-center gap-3 text-sm">
                                    <span className="w-12 shrink-0 text-xs font-semibold text-[#B84A0F]">
                                        {item.date}
                                    </span>
                                    <span className="flex-1 text-ink">{item.title}</span>
                                    <span className="text-xs text-muted">{item.status}</span>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel title="Announcements" subtitle="Read only. Hosts post here.">
                        <ul className="mt-3 space-y-3">
                            {SAMPLE_ANNOUNCEMENTS.map((item) => (
                                <li key={item.id}>
                                    <p className="text-xs text-muted">
                                        {item.author} · {item.when} · {item.audience}
                                    </p>
                                    <p className="mt-0.5 text-sm text-ink">{item.text}</p>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel
                        title="Hosts and coach"
                        subtitle="Primary Host · Co-Host · your Unit’s Coach. They see your submitted attempt only, never your other attempts."
                    />
                </aside>
            </div>

            <ConfirmDialog
                open={confirmLeave}
                title="Leave this group?"
                confirmLabel="Leave group"
                onConfirm={() => navigate('/groups')}
                onCancel={() => setConfirmLeave(false)}
            >
                You’ll leave {YOUR_UNIT.name} and lose access to its activities and leaderboard. To come back you’ll
                need the Unit code again.
            </ConfirmDialog>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const YOUR_UNIT = { name: 'BSIT 4-A', code: 'AC-2210-4A', members: 12 };

const SAMPLE_STATS = [
    {
        label: 'Assigned to you',
        value: '3 open',
        note: 'Solution pitch · Persuasive outline · Practice question round',
        highlight: true,
    },
    { label: 'Due next', value: 'Oct 28', note: 'Solution pitch · 11:59 PM' },
    { label: 'Unit total', value: '81.0', note: 'Average of 2 finalized' },
    { label: 'Rank in BSIT 4-A', value: '#6 of 11', note: 'Unit total leaderboard' },
];

// `you: true` is the signed-in Member's row (shown with their own name).
const SAMPLE_LEADERBOARD = [
    { rank: 1, name: 'Maya Santos', score: '90.0' },
    { rank: 2, name: 'Leo Tan', score: '87.5' },
    { rank: 3, name: 'Bea Lim', score: '83.0' },
    { rank: 6, you: true, score: '81.0' },
];

const COACH_FEEDBACK = {
    activity: 'Informative speech · 82',
    text: 'Strong opening and clear structure. Slow down in the middle section and cut the fillers before your conclusion.',
};

const SAMPLE_COMING_UP = [
    { date: 'Oct 28', title: 'Solution pitch', status: 'Not started' },
    { date: 'Oct 28', title: 'Persuasive outline', status: 'Submitted' },
    { date: 'Nov 4', title: 'Practice question round', status: 'Not started' },
];

const SAMPLE_ANNOUNCEMENTS = [
    {
        id: 1,
        author: 'Co-Host',
        when: '2h',
        audience: 'BSIT 4-A',
        text: 'Reminder: Solution pitch is due Wed, Oct 28. Upload your deck before you record your attempts.',
    },
    {
        id: 2,
        author: 'Primary Host',
        when: '1d',
        audience: 'All Units',
        text: 'Practice question round is open for all Units. Answer by Wed, Nov 4.',
    },
];