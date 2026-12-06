// Group banner. The group comes from GroupLayout (getGroup() in groups.api.js).

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, Mic } from 'lucide-react';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import GroupCover from './GroupCover';
import { leaveGroup } from '../groups.api';
import GroupLogo from './GroupLogo';
import SavedTemplatesModal from './SavedTemplatesModal';

// Shown after the group details for these roles, e.g. "Public group · 248 members · You're a member".
const ROLE_NOTES = {
    member: "You're a member",
    publicHost: "You're the Primary Host",
    publicCohost: "You're the Co-Host",
    publicCoach: "You're the Coach",
};

/**
 * Banner at the top of a group dashboard: the cover, then a strip with the
 * group icon, name, details and the buttons for your role.
 * - Private group: "New activity" (goes to `newActivityTo`) for whoever may create activities
 *   (Primary Host, Co-Hosts if allowed, Coaches), plus "Saved templates" when `showTemplates`.
 * - Public-group Member: "Leave group", which asks first.
 * Uses the group's uploaded cover and logo when it has them.
 */
export default function GroupHeader({ group, newActivityTo, showTemplates = false }) {
    const navigate = useNavigate();
    const [confirmLeave, setConfirmLeave] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [leaveFailed, setLeaveFailed] = useState(false);
    const [showingTemplates, setShowingTemplates] = useState(false);
    const isMember = group.role === 'member';
    const isPrivate = group.privacy !== 'public';
    // Private groups: whoever may create activities gets the button (Coaches' activities wait for approval).
    const canCreate = isPrivate && group.role !== 'unitMember' && group.permissions.create_activities;
    const isCommunity = group.kind === 'community';
    const Icon = isCommunity ? Mic : GraduationCap;

    const details = [
        `${group.visibility} group`,
        group.organization,
        `${group.memberCount} members`,
        group.primaryHost && `Primary Host ${group.primaryHost}`,
        ROLE_NOTES[group.role],
    ].filter(Boolean);

    async function leave() {
        setLeaving(true);
        setLeaveFailed(false);
        try {
            await leaveGroup(group.id);
            navigate('/groups');
        } catch {
            setLeaveFailed(true);
            setLeaving(false);
        }
    }

    return (
        <header className="overflow-hidden rounded-card bg-brand-dark text-white">
            <GroupCover src={group.coverUrl} tone={isCommunity ? 'navy' : 'teal'} className="h-24">
                <span className="absolute top-3 left-3 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    {group.visibility} group
                </span>
            </GroupCover>

            <div className="flex items-center gap-4 px-3 py-4">
                {group.logoUrl ? (
                    <GroupLogo src={group.logoUrl} className="size-10 rounded-xl" />
                ) : (
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand">
                        <Icon aria-hidden="true" className="size-5" />
                    </span>
                )}

                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-xl leading-tight">{group.name}</h1>
                    <p className="mt-1 truncate text-xs text-white/70">{details.join(' · ')}</p>
                </div>

                <div className="flex shrink-0 gap-2">
                    {isMember && (
                        <Button
                            variant="neutral"
                            size="sm"
                            className="border-danger/40! text-danger!"
                            onClick={() => setConfirmLeave(true)}
                        >
                            <LogOut aria-hidden="true" className="size-4" />
                            Leave group
                        </Button>
                    )}
                    {canCreate && showTemplates && (
                        <Button variant="neutral" size="sm" onClick={() => setShowingTemplates(true)}>
                            Saved templates
                        </Button>
                    )}
                    {canCreate && (
                        <Button to={newActivityTo} variant="neutral" size="sm">
                            New activity
                        </Button>
                    )}
                </div>
            </div>

            {showTemplates && (
                <SavedTemplatesModal groupId={group.id} open={showingTemplates} onClose={() => setShowingTemplates(false)} />
            )}

            <ConfirmDialog
                open={confirmLeave}
                title={`Leave ${group.name}?`}
                confirmLabel="Leave group"
                loading={leaving}
                loadingText="Leaving…"
                onConfirm={leave}
                onCancel={() => setConfirmLeave(false)}
            >
                You'll lose your activity slots and drafts in this group. You can join again later with its invite
                link.
                {leaveFailed && <span className="mt-2 block text-danger">Couldn’t leave the group. Try again.</span>}
            </ConfirmDialog>
        </header>
    );
}