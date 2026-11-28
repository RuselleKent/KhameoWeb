// FRONTEND ONLY: Units page (/groups/:groupId/units). Sample data is at the bottom. No backend calls.

import { useState } from 'react';
import { Plus } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import UnitCard from '../../components/UnitCard';

/** The group's Units, each with its staff and top 3 on the latest activity. */
export default function GroupUnits() {
    const [view, setView] = useState('current');
    const units = view === 'current' ? UNITS : [];

    return (
        <>
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h2 className="text-2xl leading-tight text-ink">Units</h2>
                    <p className="mt-1 text-xs text-muted">
                        Members join a Unit with its own code. Rankings are per Unit only; there’s no group-wide
                        ranking.
                    </p>
                </div>

                {/* FRONTEND ONLY: these screens aren't built yet. */}
                <div className="flex gap-2">
                    <Button variant="neutral" size="sm">
                        Staff and Unit assignments
                    </Button>
                    <Button size="sm">
                        <Plus aria-hidden="true" className="size-4" />
                        New Unit
                    </Button>
                </div>
            </div>

            <div className="mt-4 flex gap-2">
                {[
                    { id: 'current', label: 'Current units' },
                    { id: 'archived', label: 'Archived' },
                ].map((option) => (
                    <button
                        key={option.id}
                        type="button"
                        aria-pressed={view === option.id}
                        onClick={() => setView(option.id)}
                        className={cn(
                            'h-8 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                            view === option.id
                                ? 'border-brand bg-brand text-white'
                                : 'border-line bg-white text-ink hover:bg-canvas',
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            {units.length > 0 ? (
                <div className="mt-4 grid grid-cols-3 gap-4">
                    {units.map((unit) => (
                        <UnitCard
                            key={unit.id}
                            unit={unit}
                            rows={[
                                ['Members', unit.memberCount],
                                ['Coach', unit.coach],
                                ['Co-Host', unit.coHost ?? '—'],
                                ['Activities', `${unit.openActivities} open`],
                            ]}
                            topThree={unit.topThree}
                            actions={
                                <>
                                    {/* FRONTEND ONLY: the invite screen isn't built yet. */}
                                    <Button variant="neutral" size="sm">
                                        Invite
                                    </Button>
                                    <Button to={unit.id} size="sm">
                                        Open Unit
                                    </Button>
                                </>
                            }
                        />
                    ))}
                </div>
            ) : (
                <p className="mt-4 rounded-card border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
                    No archived Units.
                </p>
            )}

            <p className="mt-4 rounded-xl bg-divider/50 px-4 py-3 text-xs text-ink">
                Staff aren’t ranked. The Primary Host, Co-Hosts and Coaches appear on a leaderboard only if they also
                belong to a Unit as a Member.
            </p>
        </>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const UNITS = [
    {
        id: 'bsit-4a',
        name: 'BSIT 4-A',
        code: 'AC-2210-4A',
        status: 'Published',
        memberCount: 12,
        coach: 'Rina Villanueva',
        coHost: 'Alex Reyes',
        openActivities: 2,
        completion: 88,
        topThree: {
            activity: 'Solution pitch',
            members: [
                { name: 'Maya Santos', score: 88 },
                { name: 'Leo Tan', score: 84 },
                { name: 'Jane Cruz', score: 80 },
            ],
        },
    },
    {
        id: 'bscs-4b',
        name: 'BSCS 4-B',
        code: 'AC-2210-4B',
        status: 'Published',
        memberCount: 10,
        coach: 'Marco Dela Cruz',
        coHost: 'Alex Reyes',
        openActivities: 2,
        completion: 81,
        topThree: {
            activity: 'Solution pitch',
            members: [
                { name: 'Paula Gomez', score: 86 },
                { name: 'Rico Bautista', score: 81 },
                { name: 'Ken Uy', score: 79 },
            ],
        },
    },
    {
        id: 'speech-club',
        name: 'Speech Club Officers',
        code: 'AC-2210-SC',
        ongoing: true,
        status: 'Published',
        memberCount: 6,
        coach: 'Rina Villanueva',
        coHost: null,
        openActivities: 1,
        completion: 92,
        topThree: {
            activity: 'Solution pitch',
            members: [
                { name: 'Ella Ramos', score: 90 },
                { name: 'Dana Lee', score: 84 },
                { name: 'Ivy Santos', score: 80 },
            ],
        },
    },
];