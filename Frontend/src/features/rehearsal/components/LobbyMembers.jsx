// FRONTEND ONLY: no backend yet. "In the lobby": who has joined (with their part and mic), and who
// was invited but hasn't joined yet (with a Remind button).

import { useState } from 'react';
import Button from '../../../components/ui/Button';
import Panel from '../../groups/components/Panel';
import Pill from '../../groups/components/Pill';
import { joinedMembers, MIC_STATUS } from '../sessionText';
import Avatar from './Avatar';

/** `onRemind(member)` resolves once the reminder is sent. */
export default function LobbyMembers({ lobby, onRemind }) {
    const joined = joinedMembers(lobby.members);
    const invited = lobby.members.filter((member) => member.status === 'invited');

    return (
        <Panel title="In the lobby" subtitle={`${joined.length} of ${lobby.members.length} joined`}>
            <ul className="mt-3 space-y-2">
                {joined.map((member) => (
                    <MemberRow key={member.id} member={member} parts={lobby.parts}>
                        <Pill tone={MIC_STATUS[member.mic].tone}>{MIC_STATUS[member.mic].label}</Pill>
                    </MemberRow>
                ))}
            </ul>

            {invited.length > 0 && (
                <>
                    <p className="mt-4 text-xs text-muted">Invited, not joined yet</p>
                    <ul className="mt-2 space-y-2">
                        {invited.map((member) => (
                            <MemberRow key={member.id} member={member} parts={lobby.parts} invited>
                                <RemindButton member={member} onRemind={onRemind} />
                            </MemberRow>
                        ))}
                    </ul>
                </>
            )}
        </Panel>
    );
}

function MemberRow({ member, parts, invited = false, children }) {
    const index = parts.findIndex((part) => part.id === member.part_id);
    const part = parts[index];
    const detail = invited
        ? `Invited · ${part ? `assigned to ${part.title}` : 'unassigned'}`
        : part
          ? `Part ${index + 1} · ${part.title}`
          : 'Unassigned · listener';

    return (
        <li className="flex items-center gap-3 rounded-xl border border-divider px-3 py-2">
            <Avatar person={member} />
            <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                    {member.name}
                    {member.role === 'host' && <Pill tone="success">Host</Pill>}
                </p>
                <p className="text-[11px] text-muted">{detail}</p>
            </div>
            {children}
        </li>
    );
}

function RemindButton({ member, onRemind }) {
    const [state, setState] = useState('idle');

    async function remind() {
        setState('sending');
        try {
            await onRemind(member);
            setState('sent');
        } catch {
            setState('idle');
        }
    }

    return (
        <Button
            variant="secondary"
            size="sm"
            className="h-8"
            disabled={state === 'sent'}
            loading={state === 'sending'}
            onClick={remind}
        >
            {state === 'sent' ? 'Reminded' : 'Remind'}
        </Button>
    );
}