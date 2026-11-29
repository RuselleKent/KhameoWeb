// FRONTEND ONLY: Units page for a Co-Host (/groups/:groupId/units). Sample data is at the bottom. No backend calls.

import { useState } from 'react';
import { useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import UnitCard from '../../components/UnitCard';

/**
 * Only the Units the Primary Host assigned to this Co-Host.
 * They can approve members and see leaderboards, but can't create or close Units.
 * Below the cards: the members of one Unit (pick which with the switch).
 */
export default function CoHostUnits() {
    const { groupId } = useParams();
    const [selectedId, setSelectedId] = useState(YOUR_UNITS[0].id);
    const selected = YOUR_UNITS.find((unit) => unit.id === selectedId);

    return (
        <div className="space-y-4">
            <p className="rounded-xl bg-divider/50 px-4 py-3 text-xs text-ink">
                You supervise only the Units the Primary Host assigned to you. You can approve members for these
                Units. You can’t create or close Units.
            </p>

            <div className="grid grid-cols-2 gap-4">
                {YOUR_UNITS.map((unit) => (
                    <UnitCard
                        key={unit.id}
                        unit={unit}
                        rows={[
                            ['Members', unit.memberCount],
                            ['Coach', unit.coach],
                            ['Activities', `${unit.openActivities} open`],
                            ['Join requests', unit.joinRequests],
                        ]}
                        topThree={unit.topThree}
                        actions={
                            <>
                                {/* Relative links: /groups/:groupId/units/:unitId */}
                                <Button to={unit.id} variant="neutral" size="sm">
                                    Join requests
                                </Button>
                                <div className="flex gap-2">
                                    <Button to={`${unit.id}?view=leaderboard`} size="sm">
                                        Leaderboard
                                    </Button>
                                    {unit.canSeeAnalytics && (
                                        <Button to={`/groups/${groupId}/analytics`} size="sm">
                                            Unit analytics
                                        </Button>
                                    )}
                                </div>
                            </>
                        }
                    />
                ))}
            </div>

            <Panel
                title={`Members · ${selected.name}`}
                subtitle="Staff aren’t listed or ranked here."
                action={
                    <div role="group" aria-label="Show members of" className="flex gap-1 rounded-lg bg-canvas p-1">
                        {YOUR_UNITS.map((unit) => (
                            <button
                                key={unit.id}
                                type="button"
                                aria-pressed={unit.id === selectedId}
                                onClick={() => setSelectedId(unit.id)}
                                className={cn(
                                    'h-7 rounded-md px-2.5 text-xs font-semibold transition-colors',
                                    unit.id === selectedId ? 'bg-brand text-white' : 'text-muted hover:text-ink',
                                )}
                            >
                                {unit.name}
                            </button>
                        ))}
                    </div>
                }
            >
                <table className="mt-4 w-full text-sm">
                    <thead>
                        <tr className="border-y border-divider text-left text-xs text-muted">
                            <th className="py-2.5 font-normal">Member</th>
                            <th className="w-32 py-2.5 font-normal">Joined</th>
                            <th className="w-24 py-2.5 font-normal">Done</th>
                        </tr>
                    </thead>
                    <tbody>
                        {selected.members.map((member) => (
                            <tr key={member.name} className="border-b border-divider">
                                <td className="py-3 text-ink">{member.name}</td>
                                <td className="py-3 text-ink">{member.joined}</td>
                                <td className="py-3 text-ink">{member.done}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="mt-3 text-xs text-muted">Members shown for this unit</p>
            </Panel>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// Same Unit ids as GroupUnits, so "Join requests" and "Leaderboard" open the same Unit page.
// `members` is a sample of each Unit's list, not all of them.
// ---------------------------------------------------------------------------

const YOUR_UNITS = [
    {
        id: 'bsit-4a',
        name: 'BSIT 4-A',
        code: 'AC-2210-4A',
        status: 'Published',
        memberCount: 12,
        coach: 'Rina Villanueva',
        openActivities: 2,
        joinRequests: 1,
        canSeeAnalytics: true,
        topThree: {
            activity: 'Solution pitch',
            members: [
                { name: 'Maya Santos', score: 88 },
                { name: 'Leo Tan', score: 84 },
                { name: 'Jane Cruz', score: 80 },
            ],
        },
        members: [
            { name: 'Jane Cruz', joined: 'Aug 12', done: '4 of 4' },
            { name: 'Maya Santos', joined: 'Aug 12', done: '4 of 4' },
            { name: 'Leo Tan', joined: 'Aug 13', done: '4 of 4' },
            { name: 'Carlo Dizon', joined: 'Oct 20', done: '2 of 4' },
            { name: 'Bea Lim', joined: 'Aug 12', done: '3 of 4' },
            { name: 'Nico Reyes', joined: 'Aug 14', done: '4 of 4' },
        ],
    },
    {
        id: 'bscs-4b',
        name: 'BSCS 4-B',
        code: 'AC-2210-4B',
        status: 'Published',
        memberCount: 10,
        coach: 'Marco Dela Cruz',
        openActivities: 2,
        joinRequests: 1,
        canSeeAnalytics: false,
        topThree: {
            activity: 'Solution pitch',
            members: [
                { name: 'Paula Gomez', score: 86 },
                { name: 'Rico Bautista', score: 81 },
                { name: 'Ken Uy', score: 79 },
            ],
        },
        members: [
            { name: 'Paula Gomez', joined: 'Aug 12', done: '4 of 4' },
            { name: 'Rico Bautista', joined: 'Aug 12', done: '4 of 4' },
            { name: 'Ken Uy', joined: 'Aug 15', done: '3 of 4' },
            { name: 'Lara Mendoza', joined: 'Sep 2', done: '3 of 4' },
            { name: 'Miguel Santos', joined: 'Oct 21', done: '1 of 4' },
        ],
    },
];