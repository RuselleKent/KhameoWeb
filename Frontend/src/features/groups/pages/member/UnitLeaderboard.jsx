// FRONTEND ONLY: Leaderboard tab for a Member of a private group (/groups/:groupId/leaderboard).
// Sample data is at the bottom. No backend calls.

import { useState } from 'react';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';

/**
 * Top 10 of the Member's Unit for one activity, or for the Unit total.
 * Rankings are per Unit only; a Member below 10th sees only their own rank.
 */
export default function UnitLeaderboard() {
    const { user } = useAuth();
    const yourName = user?.display_name || user?.name || 'You';
    const [boardId, setBoardId] = useState(BOARDS[0].id);
    const board = BOARDS.find((item) => item.id === boardId);

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-ink">Your Unit</span>
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">{UNIT_NAME}</span>

                <span className="ml-auto text-xs font-semibold text-ink">Activity</span>
                <div role="group" aria-label="Leaderboard for" className="flex gap-1.5">
                    {BOARDS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={item.id === boardId}
                            onClick={() => setBoardId(item.id)}
                            className={cn(
                                'h-7 rounded-full px-2.5 text-xs font-semibold transition-colors',
                                item.id === boardId ? 'bg-brand text-white' : 'bg-white text-ink hover:bg-divider',
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            <p className="rounded-xl bg-divider/50 px-4 py-3 text-xs text-ink">
                You see your Unit’s top 10. If you’re below 10, only you see your own rank.
            </p>

            <Panel title={`Top 10 · ${board.label} · ${UNIT_NAME}`}>
                <table className="mt-3 w-full text-sm">
                    <tbody>
                        {board.rows.map((row, index) => {
                            const rank = index + 1;
                            return (
                                <tr
                                    key={rank}
                                    className={cn('border-t border-divider', row.you && 'bg-accent-soft font-semibold')}
                                >
                                    <td
                                        className={cn(
                                            'w-14 py-2.5 pl-2',
                                            rank <= 3 ? 'font-semibold text-accent' : 'text-ink',
                                        )}
                                    >
                                        {rank}
                                    </td>
                                    <td className="py-2.5 text-ink">{row.you ? `${yourName} · you` : row.name}</td>
                                    <td className="w-24 py-2.5 pr-2 text-right text-ink tabular-nums">{row.score}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </Panel>

            <p className="text-xs text-muted">Published by the Primary Host · finalized scores only</p>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// `you: true` is the signed-in Member's row (shown with their own name).
// ---------------------------------------------------------------------------

const UNIT_NAME = 'BSIT 4-A';

const BOARDS = [
    {
        id: 'solution-pitch',
        label: 'Solution pitch',
        rows: [
            { name: 'Maya Santos', score: 88 },
            { name: 'Leo Tan', score: 84 },
            { you: true, score: 80 },
            { name: 'Carlo Dizon', score: 79 },
            { name: 'Bea Lim', score: 77 },
            { name: 'Nico Reyes', score: 75 },
            { name: 'Ana Reyes', score: 74 },
            { name: 'Joel Mercado', score: 71 },
            { name: 'Kris Tan', score: 70 },
            { name: 'Mia Reyes', score: 68 },
        ],
    },
    {
        id: 'informative-speech',
        label: 'Informative speech',
        rows: [
            { name: 'Maya Santos', score: 92 },
            { name: 'Leo Tan', score: 91 },
            { name: 'Bea Lim', score: 89 },
            { name: 'Nico Reyes', score: 86 },
            { name: 'Carlo Dizon', score: 84 },
            { you: true, score: 82 },
            { name: 'Ana Reyes', score: 80 },
            { name: 'Kris Tan', score: 77 },
            { name: 'Joel Mercado', score: 74 },
            { name: 'Mia Reyes', score: 72 },
        ],
    },
    {
        id: 'unit-total',
        label: 'Unit total',
        rows: [
            { name: 'Maya Santos', score: '90.0' },
            { name: 'Leo Tan', score: '87.5' },
            { name: 'Bea Lim', score: '83.0' },
            { name: 'Carlo Dizon', score: '81.5' },
            { name: 'Nico Reyes', score: '81.2' },
            { you: true, score: '81.0' },
            { name: 'Ana Reyes', score: '77.0' },
            { name: 'Kris Tan', score: '73.5' },
            { name: 'Joel Mercado', score: '72.5' },
            { name: 'Mia Reyes', score: '70.0' },
        ],
    },
];