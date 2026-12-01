// FRONTEND ONLY: no backend yet. "Sections and parts" in the lobby: who speaks each section,
// auto-assign, and reordering. Every change goes through the page, which calls rehearsal.api.js.

import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import { assignedCount, formatPartTime } from '../sessionText';
import Avatar from './Avatar';

/**
 * `onAssign(partId, memberId | null)`, `onAutoAssign()` and `onReorder(partIds)` save the change.
 * `busy` turns the buttons off while a change is saving.
 */
export default function SectionsPanel({ lobby, busy, onAssign, onAutoAssign, onReorder }) {
    const [editing, setEditing] = useState(null);
    const [reordering, setReordering] = useState(false);
    const assigned = assignedCount(lobby.parts);

    function move(index, step) {
        const ids = lobby.parts.map((part) => part.id);
        const [moved] = ids.splice(index, 1);
        ids.splice(index + step, 0, moved);
        onReorder(ids);
    }

    return (
        <Panel
            title="Sections and parts"
            subtitle="Assign each section to a member. Members you leave unassigned stay in the lobby as listeners with their mic off."
            action={
                <Pill tone={assigned === lobby.parts.length ? 'success' : 'warning'}>
                    {assigned} of {lobby.parts.length} assigned
                </Pill>
            }
        >
            <table className="mt-4 w-full text-left text-sm">
                <thead className="text-[11px] text-muted">
                    <tr>
                        <th className="w-8 pb-2 font-normal">#</th>
                        <th className="pb-2 font-normal">Section</th>
                        <th className="w-20 pb-2 font-normal">Time</th>
                        <th className="pb-2 font-normal">Assigned to</th>
                        <th className="w-28 pb-2">
                            <span className="sr-only">Change</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {lobby.parts.map((part, index) => (
                        <tr key={part.id} className="border-t border-divider">
                            <td className="py-2.5 text-xs text-muted">{index + 1}</td>
                            <td className="py-2.5 text-xs text-ink">{part.title}</td>
                            <td className="py-2.5 text-xs text-ink">{formatPartTime(part.seconds)}</td>
                            <td className="py-2.5">
                                {editing === part.id ? (
                                    <select
                                        autoFocus
                                        aria-label={`Speaker for ${part.title}`}
                                        value={part.speaker?.id ?? ''}
                                        disabled={busy}
                                        onChange={(event) => {
                                            onAssign(part.id, event.target.value || null);
                                            setEditing(null);
                                        }}
                                        onBlur={() => setEditing(null)}
                                        className="h-8 rounded-lg border border-field bg-white px-2 text-xs text-ink"
                                    >
                                        <option value="">Unassigned (listener)</option>
                                        {lobby.members.map((member) => (
                                            <option key={member.id} value={member.id}>
                                                {member.name}
                                                {member.status === 'invited' ? ' (invited)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                ) : part.speaker ? (
                                    <span className="flex items-center gap-2 text-xs text-ink">
                                        <Avatar person={part.speaker} className="size-6 text-[10px]" />
                                        {part.speaker.name}
                                    </span>
                                ) : (
                                    <span className="rounded-full border border-accent px-2 py-0.5 text-[11px] text-[#C25E1F]">
                                        Unassigned
                                    </span>
                                )}
                            </td>
                            <td className="py-2.5 text-right">
                                {reordering ? (
                                    <span className="flex justify-end gap-1">
                                        <ArrowButton
                                            label={`Move ${part.title} up`}
                                            disabled={busy || index === 0}
                                            onClick={() => move(index, -1)}
                                        >
                                            <ArrowUp aria-hidden="true" className="size-3.5" />
                                        </ArrowButton>
                                        <ArrowButton
                                            label={`Move ${part.title} down`}
                                            disabled={busy || index === lobby.parts.length - 1}
                                            onClick={() => move(index, 1)}
                                        >
                                            <ArrowDown aria-hidden="true" className="size-3.5" />
                                        </ArrowButton>
                                    </span>
                                ) : (
                                    <Button
                                        variant="neutral"
                                        size="sm"
                                        className="h-8"
                                        disabled={busy}
                                        onClick={() => setEditing(part.id)}
                                    >
                                        Change
                                    </Button>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-4 flex gap-2">
                <Button variant="neutral" size="sm" disabled={busy || reordering} onClick={onAutoAssign}>
                    Auto-assign evenly
                </Button>
                <Button variant="neutral" size="sm" onClick={() => setReordering((value) => !value)}>
                    {reordering ? 'Done reordering' : 'Reorder sections'}
                </Button>
            </div>
        </Panel>
    );
}

function ArrowButton({ label, disabled, onClick, children }) {
    return (
        <button
            type="button"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className="grid size-8 place-items-center rounded-lg border border-divider text-ink hover:bg-canvas disabled:opacity-40"
        >
            {children}
        </button>
    );
}