// Leaderboard (/groups/:groupId/leaderboard) for a Member of a private group: the top 10 of their Unit for each
// published activity, and for the Unit total. From getUnitLeaderboard() in memberUnit.api.js.

import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import { getUnitLeaderboard } from '../../memberUnit.api';

/** Rankings are per Unit only; a Member below 10th sees only their own rank under the top 10. */
export default function UnitLeaderboard() {
    const { group } = useOutletContext();
    const load = useCallback(() => getUnitLeaderboard(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the leaderboard">
            {data && <Boards unit={data.unit} boards={data.boards} />}
        </PageState>
    );
}

function Boards({ unit, boards }) {
    // The Unit total comes last; open it first.
    const [boardId, setBoardId] = useState(boards.at(-1).id);
    const board = boards.find((item) => item.id === boardId);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink">Your Unit</span>
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">{unit}</span>
                <span className="ml-auto text-xs font-semibold text-ink">Activity</span>
                <div role="group" aria-label="Leaderboard for" className="flex flex-wrap gap-1.5">
                    {boards.map((item) => (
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

            <Panel title={`Top 10 · ${board.label} · ${unit}`}>
                {board.rows.length > 0 ? (
                    <table className="mt-3 w-full text-sm">
                        <tbody>
                            {board.rows.map((row) => (
                                <tr
                                    key={`${row.rank}-${row.name}`}
                                    className={cn('border-t border-divider', row.you && 'bg-accent-soft font-semibold')}
                                >
                                    <td className={cn('w-14 py-2.5 pl-2', row.rank <= 3 ? 'font-semibold text-accent' : 'text-ink')}>
                                        {row.rank}
                                    </td>
                                    <td className="py-2.5 text-ink">{row.you ? `${row.name} · you` : row.name}</td>
                                    <td className="w-24 py-2.5 pr-2 text-right text-ink tabular-nums">{row.score}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p className="mt-3 text-sm text-muted">No published results yet.</p>
                )}
            </Panel>
            <p className="text-xs text-muted">Published by the Primary Host · graded scores only</p>
        </div>
    );
}
