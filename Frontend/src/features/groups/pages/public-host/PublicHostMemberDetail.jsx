// One member of a public group (/groups/:groupId/members/:memberId): profile, numbers, every activity and their
// part in it. The Primary Host changes their role, suspends or removes them; a Co-Host only views.
// From public.api.js (docs/api-members.md sections 3–4).

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { formatDay } from '../../../../lib/formatDate';
import { formatShortDay } from '../../../home/dates';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import Modal from '../../components/Modal';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { initials } from '../../components/timeAgo';
import { ROLE_LABELS } from '../../groups.api';
import { changeMemberRole, getPublicMember, removeMember, setMemberSuspended } from '../../public.api';

const ROLE_TONES = { primary_host: 'success', co_host: 'success', coach: 'info', member: 'neutral' };
const STATUS_TONES = { Active: 'success', Waitlisted: 'warning', Inactive: 'neutral', Suspended: 'danger' };
const HISTORY_TONES = {
    Submitted: 'warning',
    Draft: 'info',
    'No attempt yet': 'neutral',
    'Not joined': 'neutral',
    Published: 'success',
};
const FEEDBACK_TONES = { Pending: 'neutral', Received: 'success' };

// Smaller buttons so all three fit on one line in the "Manage" box.
const MANAGE_BUTTON = 'h-8! px-3! text-xs!';

// Roles the Primary Host can give. There is only one Primary Host, so it isn't a choice.
const ROLE_CHOICES = [
    { id: 'member', role: 'Member', description: 'Joins activities and records.' },
    { id: 'coach', role: 'Coach', description: 'Creates activities and gives feedback. No scores.' },
    { id: 'co_host', role: 'Co-Host', description: 'Publishes activities and manages slots. Can’t admit members.' },
];

export default function PublicHostMemberDetail() {
    const { memberId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(() => getPublicMember(group.id, memberId), [group.id, memberId]);
    const { data, setData, loading, error, reload } = useLoad(load);

    // Breadcrumb: "Members / Lisa Gonzales".
    useEffect(() => {
        setPageCrumb(`Members / ${data?.name ?? 'Member'}`);
        return () => setPageCrumb(null);
    }, [data?.name, setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="this member">
            {data && <MemberView group={group} member={data} setMember={setData} />}
        </PageState>
    );
}

function MemberView({ group, member, setMember }) {
    const navigate = useNavigate();
    const [dialog, setDialog] = useState(null); // 'role' | 'suspend' | 'remove' | null
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');
    const membersPath = `/groups/${group.id}/members`;
    const firstName = member.name.split(' ')[0];
    const isSuspended = member.status === 'Suspended';

    async function run(request, after) {
        setBusy(true);
        setActionError('');
        try {
            const result = await request();
            if (after) after(result);
            setDialog(null);
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'That didn’t work. Try again.');
            setDialog(null);
        } finally {
            setBusy(false);
        }
    }

    const membership = [
        { label: 'Role', value: ROLE_LABELS[member.role] },
        { label: 'Joined', value: formatDay(member.joined_at) },
        { label: 'Joined through', value: member.joined_through },
        { label: 'Current slot', value: member.current_slots.join(', ') || 'None' },
        { label: 'Waitlists', value: member.waitlists.join(', ') || 'None' },
        { label: 'Activities joined', value: member.activities },
    ];

    return (
        <div className="space-y-4">
            <Link to={membersPath} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark">
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                All members
            </Link>

            <Panel className="flex items-center gap-5">
                <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#FBE4E2] text-xl text-ink">
                    {initials(member.name)}
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl leading-tight text-ink">{member.name}</h2>
                        <Pill tone={ROLE_TONES[member.role]}>{ROLE_LABELS[member.role]}</Pill>
                        <Pill tone={STATUS_TONES[member.status]}>{member.status}</Pill>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                        {[member.email, `Joined ${formatDay(member.joined_at)}`].filter(Boolean).join(' · ')}
                    </p>
                    {member.bio && <p className="mt-1 text-xs text-ink">“{member.bio}”</p>}
                </div>
                <dl className="flex shrink-0 gap-8">
                    {member.stats.map((stat) => (
                        <div key={stat.label}>
                            <dd className="font-display text-xl text-ink">{stat.value}</dd>
                            <dt className="text-[11px] text-muted">{stat.label}</dt>
                        </div>
                    ))}
                </dl>
            </Panel>

            {actionError && <p className="text-xs text-danger">{actionError}</p>}

            <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                <Panel title="Activity history">
                    {member.history.length > 0 ? (
                        <table className="mt-3 w-full text-left text-sm">
                            <thead className="text-xs text-muted">
                                <tr>
                                    <th className="py-2 font-normal">Activity</th>
                                    <th className="w-28 py-2 font-normal">Slot</th>
                                    <th className="w-40 py-2 font-normal">Status</th>
                                    <th className="w-24 py-2 font-normal">Claps</th>
                                    <th className="w-32 py-2 font-normal">Coach feedback</th>
                                </tr>
                            </thead>
                            <tbody>
                                {member.history.map((row) => (
                                    <tr key={row.activity_id} className="border-t border-divider">
                                        <td className="py-3">
                                            <p className="font-semibold text-ink">{row.activity}</p>
                                            <p className="text-xs text-muted">Due {formatShortDay(row.due_at)}</p>
                                        </td>
                                        <td className={cn('py-3 text-xs', row.slot ? 'text-ink' : 'text-muted')}>
                                            {row.slot ? `#${row.slot}` : row.waiting ? 'Waitlist' : 'Not joined'}
                                        </td>
                                        <td className="py-3">
                                            <Pill tone={HISTORY_TONES[row.status]}>{row.status}</Pill>
                                        </td>
                                        <td className="py-3 text-xs text-ink">{row.reactions ?? '—'}</td>
                                        <td className="py-3">
                                            {row.feedback ? <Pill tone={FEEDBACK_TONES[row.feedback]}>{row.feedback}</Pill> : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-3 text-sm text-muted">No activities yet.</p>
                    )}
                </Panel>

                <aside className="space-y-4">
                    <Panel title="Membership">
                        <dl className="mt-3">
                            {membership.map((row) => (
                                <div key={row.label} className="flex justify-between gap-4 border-t border-divider py-3 text-xs">
                                    <dt className="text-muted">{row.label}</dt>
                                    <dd className="text-right font-semibold text-ink">{row.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </Panel>

                    {member.can_manage && (
                        <section className="rounded-card bg-brand-soft p-4">
                            <h3 className="text-sm font-semibold text-brand-dark">Manage {firstName}</h3>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Button variant="neutral" size="sm" className={MANAGE_BUTTON} disabled={busy} onClick={() => setDialog('role')}>
                                    Change role
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={busy}
                                    className={cn(
                                        MANAGE_BUTTON,
                                        isSuspended ? 'bg-white text-ink!' : 'bg-[#FBE4E2] text-danger! hover:bg-[#F8D3CF]!',
                                    )}
                                    onClick={() =>
                                        isSuspended
                                            ? run(() => setMemberSuspended(group.id, member.id, false), setMember)
                                            : setDialog('suspend')
                                    }
                                >
                                    {isSuspended ? 'Unsuspend' : 'Suspend'}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={busy}
                                    className={cn(MANAGE_BUTTON, 'bg-[#FBE4E2] text-danger! hover:bg-[#F8D3CF]!')}
                                    onClick={() => setDialog('remove')}
                                >
                                    Remove from group
                                </Button>
                            </div>
                        </section>
                    )}
                </aside>
            </div>

            <Modal open={dialog === 'role'} onClose={() => setDialog(null)} label="Change role">
                <RoleForm
                    name={firstName}
                    current={member.role}
                    saving={busy}
                    onCancel={() => setDialog(null)}
                    onSave={(nextRole) => run(() => changeMemberRole(group.id, member.id, nextRole), setMember)}
                />
            </Modal>

            <ConfirmDialog
                open={dialog === 'suspend'}
                title={`Suspend ${firstName}?`}
                confirmLabel="Suspend"
                loading={busy}
                loadingText="Suspending…"
                onCancel={() => setDialog(null)}
                onConfirm={() => run(() => setMemberSuspended(group.id, member.id, true), setMember)}
            >
                They can’t open the group, join activities, record or clap until you unsuspend them.
            </ConfirmDialog>

            <ConfirmDialog
                open={dialog === 'remove'}
                title={`Remove ${firstName}?`}
                confirmLabel="Remove"
                loading={busy}
                loadingText="Removing…"
                onCancel={() => setDialog(null)}
                onConfirm={() => run(() => removeMember(group.id, member.id), () => navigate(membersPath))}
            >
                They lose their slots, waitlist places and submissions here. They can only come back through your invite
                link.
            </ConfirmDialog>
        </div>
    );
}

/** Pick Member, Coach or Co-Host. Its own component so the choice starts from the current role each time. */
function RoleForm({ name, current, saving, onCancel, onSave }) {
    const [choice, setChoice] = useState(current);

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                onSave(choice);
            }}
        >
            <h2 className="pr-8 text-lg leading-tight text-ink">Change {name}’s role</h2>
            <fieldset className="mt-4 space-y-2">
                <legend className="sr-only">Role</legend>
                {ROLE_CHOICES.map((option) => (
                    <label
                        key={option.id}
                        className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-xl border p-3',
                            choice === option.id ? 'border-brand bg-brand-soft' : 'border-divider',
                        )}
                    >
                        <input
                            type="radio"
                            name="role"
                            value={option.id}
                            checked={choice === option.id}
                            onChange={() => setChoice(option.id)}
                            className="mt-0.5 accent-brand"
                        />
                        <span>
                            <span className="block text-sm font-semibold text-ink">{option.role}</span>
                            <span className="block text-xs text-muted">{option.description}</span>
                        </span>
                    </label>
                ))}
            </fieldset>
            <div className="mt-5 flex justify-end gap-2">
                <Button variant="neutral" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={choice === current} loading={saving} loadingText="Saving…">
                    Save role
                </Button>
            </div>
        </form>
    );
}
