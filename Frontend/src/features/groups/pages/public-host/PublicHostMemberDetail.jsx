// FRONTEND ONLY: one member of a public group (/groups/:groupId/members/:memberId).
// The Primary Host can manage them; a Co-Host only views (the "Manage" box is hidden).
// Sample data is at the bottom. Change role, Suspend and Remove only change this screen. No backend calls.
// BACKEND: load the member by `memberId` (profile, stats, activity history, membership).
// "Change role", "Suspend" and "Remove from group" become API calls with `memberId`.

import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { cn } from '../../../../lib/utils';
import Modal from '../../components/Modal';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

const ROLE_TONES = { 'Co-Host': 'success', Coach: 'info', Member: 'neutral' };
const STATUS_TONES = { Active: 'success', Waitlisted: 'warning', Inactive: 'neutral', Suspended: 'danger' };
const HISTORY_TONES = {
    'Submitted · waiting': 'warning',
    Draft: 'info',
    'No attempt yet': 'neutral',
    'Not started': 'neutral',
    Waitlisted: 'warning',
    Published: 'success',
};
const FEEDBACK_TONES = { Pending: 'neutral', Received: 'success' };

// Smaller buttons so all three fit on one line in the "Manage" box.
const MANAGE_BUTTON = 'h-8! px-3! text-xs!';

// Roles the Primary Host can give. There is only one Primary Host, so it isn't a choice.
const ROLE_CHOICES = [
    { role: 'Member', description: 'Joins activities and records.' },
    { role: 'Coach', description: 'Creates activities and gives feedback. No scores.' },
    { role: 'Co-Host', description: 'Publishes activities and manages slots. Can’t admit members.' },
];

/** Profile, activity history, membership facts and the Primary Host's controls for one member. */
export default function PublicHostMemberDetail() {
    const { groupId, memberId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const navigate = useNavigate();
    const member = SAMPLE_MEMBER_DETAILS[memberId];
    // Only the Primary Host changes roles, suspends or removes members.
    const canManage = group.role === 'publicHost';
    const membersPath = `/groups/${groupId}/members`;

    // FRONTEND ONLY: changes made on this screen. BACKEND: the reloaded member after each call.
    const [role, setRole] = useState(member?.role);
    const [status, setStatus] = useState(member?.status);
    const [dialog, setDialog] = useState(null); // 'role' | 'suspend' | 'remove' | null

    // Breadcrumb: "Members / Lisa Gonzales".
    useEffect(() => {
        setPageCrumb(`Members / ${member?.name ?? 'Member'}`);
        return () => setPageCrumb(null);
    }, [member, setPageCrumb]);

    if (!member) {
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm font-semibold text-ink">Member not found</p>
                <p className="mt-1 text-sm text-muted">They may have left the group.</p>
                <Button to={membersPath} variant="secondary" size="sm" className="mt-4">
                    Back to members
                </Button>
            </Panel>
        );
    }

    const firstName = member.name.split(' ')[0];
    const isSuspended = status === 'Suspended';
    const membership = [
        { label: 'Role', value: role },
        { label: 'Joined', value: member.joined },
        { label: 'Joined through', value: member.joinedThrough },
        { label: 'Current slot', value: member.currentSlot || 'None' },
        { label: 'Waitlists', value: member.waitlists || 'None' },
        { label: 'Streak', value: member.streak },
    ];

    return (
        <div className="space-y-4">
            <Link
                to={membersPath}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
            >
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
                        <Pill tone={ROLE_TONES[role]}>{role}</Pill>
                        <Pill tone={STATUS_TONES[status]}>{status}</Pill>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                        {member.email} · {member.city} · Joined {member.joined} via invite link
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

            <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                <Panel title="Activity history">
                    <table className="mt-3 w-full text-left text-sm">
                        <thead className="text-xs text-muted">
                            <tr>
                                <th className="py-2 font-normal">Activity</th>
                                <th className="w-28 py-2 font-normal">Slot</th>
                                <th className="w-40 py-2 font-normal">Status</th>
                                <th className="w-24 py-2 font-normal">Reactions</th>
                                <th className="w-32 py-2 font-normal">Coach feedback</th>
                            </tr>
                        </thead>
                        <tbody>
                            {member.history.map((row) => (
                                <tr key={row.activity} className="border-t border-divider">
                                    <td className="py-3">
                                        <p className="font-semibold text-ink">{row.activity}</p>
                                        <p className="text-xs text-muted">Due {row.due}</p>
                                    </td>
                                    <td className={cn('py-3 text-xs', row.slot ? 'text-ink' : 'text-muted')}>
                                        {row.slot || 'Not joined'}
                                    </td>
                                    <td className="py-3">
                                        <Pill tone={HISTORY_TONES[row.status]}>{row.status}</Pill>
                                    </td>
                                    <td className="py-3 text-xs text-ink">{row.reactions ?? '—'}</td>
                                    <td className="py-3">
                                        <Pill tone={FEEDBACK_TONES[row.feedback]}>{row.feedback || '—'}</Pill>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>

                <aside className="space-y-4">
                    <Panel title="Membership">
                        <dl className="mt-3">
                            {membership.map((row) => (
                                <div
                                    key={row.label}
                                    className="flex justify-between gap-4 border-t border-divider py-3 text-xs"
                                >
                                    <dt className="text-muted">{row.label}</dt>
                                    <dd className="text-right font-semibold text-ink">{row.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </Panel>

                    {canManage && (
                        <section className="rounded-card bg-brand-soft p-4">
                            <h3 className="text-sm font-semibold text-brand-dark">Manage {firstName}</h3>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Button
                                    variant="neutral"
                                    size="sm"
                                    className={MANAGE_BUTTON}
                                    onClick={() => setDialog('role')}
                                >
                                    Change role
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={cn(
                                        MANAGE_BUTTON,
                                        isSuspended
                                            ? 'bg-white text-ink!'
                                            : 'bg-[#FBE4E2] text-danger! hover:bg-[#F8D3CF]!',
                                    )}
                                    onClick={() => (isSuspended ? setStatus('Active') : setDialog('suspend'))}
                                >
                                    {isSuspended ? 'Unsuspend' : 'Suspend'}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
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
                    current={role}
                    onCancel={() => setDialog(null)}
                    onSave={(nextRole) => {
                        setRole(nextRole);
                        setDialog(null);
                    }}
                />
            </Modal>

            <ConfirmDialog
                open={dialog === 'suspend'}
                title={`Suspend ${firstName}?`}
                confirmLabel="Suspend"
                onCancel={() => setDialog(null)}
                onConfirm={() => {
                    setStatus('Suspended');
                    setDialog(null);
                }}
            >
                They stay in the group but can’t join activities, record or react until you unsuspend them.
            </ConfirmDialog>

            <ConfirmDialog
                open={dialog === 'remove'}
                title={`Remove ${firstName}?`}
                confirmLabel="Remove"
                onCancel={() => setDialog(null)}
                // FRONTEND ONLY: goes back to the list; the sample list doesn't change.
                onConfirm={() => navigate(membersPath)}
            >
                They lose their slot{member.currentSlot ? ` (${member.currentSlot})` : ''} and their place on any
                waitlist. They can only come back through your invite link.
            </ConfirmDialog>
        </div>
    );
}

/** Pick Member, Coach or Co-Host. Its own component so the choice starts from the current role each time. */
function RoleForm({ name, current, onCancel, onSave }) {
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
                        key={option.role}
                        className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-xl border p-3',
                            choice === option.role ? 'border-brand bg-brand-soft' : 'border-divider',
                        )}
                    >
                        <input
                            type="radio"
                            name="role"
                            value={option.role}
                            checked={choice === option.role}
                            onChange={() => setChoice(option.role)}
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
                <Button type="submit" size="sm" disabled={choice === current}>
                    Save role
                </Button>
            </div>
        </form>
    );
}

function initials(name) {
    return name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page, keyed by member id (same ids as the Members tab).
// Replace with the backend later. In `history`, an empty `slot` means "Not joined";
// `reactions: null` and `feedback: ''` show a dash.
// ---------------------------------------------------------------------------

const SAMPLE_MEMBER_DETAILS = {
    'lisa-gonzales': {
        name: 'Lisa Gonzales',
        email: 'lisa.gonzales@gmail.com',
        city: 'Quezon City',
        bio: 'Nursing student who loves telling stories about my lola’s province.',
        role: 'Member',
        status: 'Active',
        joined: 'Sep 12, 2026',
        joinedThrough: 'Invite link from Paolo Cruz',
        currentSlot: 'Storytelling Night · #1',
        waitlists: '',
        streak: '3 weeks',
        stats: [
            { label: 'Activities joined', value: '4 of 5' },
            { label: 'Reactions received', value: 73 },
            { label: 'Coach feedback', value: 3 },
            { label: 'Last active', value: '2h ago' },
        ],
        history: [
            {
                activity: 'Storytelling Night',
                due: 'Oct 30',
                slot: '#1',
                status: 'Submitted · waiting',
                reactions: null,
                feedback: 'Pending',
            },
            {
                activity: 'Impromptu Monday',
                due: 'Nov 2',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Lightning Talks',
                due: 'Nov 6',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Persuasive Minute',
                due: 'Oct 14',
                slot: '#2',
                status: 'Published',
                reactions: 31,
                feedback: 'Received',
            },
            {
                activity: 'Two truths and a talk',
                due: 'Sep 28',
                slot: '#5',
                status: 'Published',
                reactions: 18,
                feedback: 'Received',
            },
        ],
    },
    'mark-lim': {
        name: 'Mark Lim',
        email: 'mark.lim@yahoo.com',
        city: 'Malolos',
        bio: 'Engineer practicing for client presentations.',
        role: 'Member',
        status: 'Active',
        joined: 'Sep 14, 2026',
        joinedThrough: 'Invite link from Paolo Cruz',
        currentSlot: 'Storytelling Night · #2',
        waitlists: '',
        streak: '2 weeks',
        stats: [
            { label: 'Activities joined', value: '3 of 5' },
            { label: 'Reactions received', value: 45 },
            { label: 'Coach feedback', value: 2 },
            { label: 'Last active', value: '5h ago' },
        ],
        history: [
            {
                activity: 'Storytelling Night',
                due: 'Oct 30',
                slot: '#2',
                status: 'Submitted · waiting',
                reactions: null,
                feedback: 'Pending',
            },
            {
                activity: 'Impromptu Monday',
                due: 'Nov 2',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Lightning Talks',
                due: 'Nov 6',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Persuasive Minute',
                due: 'Oct 14',
                slot: '#6',
                status: 'Published',
                reactions: 27,
                feedback: 'Received',
            },
            {
                activity: 'Two truths and a talk',
                due: 'Sep 28',
                slot: '#9',
                status: 'Published',
                reactions: 18,
                feedback: 'Received',
            },
        ],
    },
    'gab-alonzo': {
        name: 'Gab Alonzo',
        email: 'gab.alonzo@gmail.com',
        city: 'Sta. Maria',
        bio: 'Spoken word fan. Here to get less nervous on stage.',
        role: 'Member',
        status: 'Active',
        joined: 'Sep 20, 2026',
        joinedThrough: 'Invite link from Paolo Cruz',
        currentSlot: 'Storytelling Night · #3',
        waitlists: '',
        streak: '1 week',
        stats: [
            { label: 'Activities joined', value: '3 of 5' },
            { label: 'Reactions received', value: 38 },
            { label: 'Coach feedback', value: 1 },
            { label: 'Last active', value: 'Yesterday' },
        ],
        history: [
            {
                activity: 'Storytelling Night',
                due: 'Oct 30',
                slot: '#3',
                status: 'Submitted · waiting',
                reactions: null,
                feedback: 'Pending',
            },
            {
                activity: 'Impromptu Monday',
                due: 'Nov 2',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Lightning Talks',
                due: 'Nov 6',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Persuasive Minute',
                due: 'Oct 14',
                slot: '#8',
                status: 'Published',
                reactions: 38,
                feedback: 'Received',
            },
            {
                activity: 'Two truths and a talk',
                due: 'Sep 28',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
        ],
    },
    'carla-diaz': {
        name: 'Carla Diaz',
        email: 'carla.diaz@gmail.com',
        city: 'Meycauayan',
        bio: 'Thesis defense in December. I need stage time!',
        role: 'Member',
        status: 'Waitlisted',
        joined: 'Oct 2, 2026',
        joinedThrough: 'Invite link from Paolo Cruz',
        currentSlot: '',
        waitlists: 'Storytelling Night · #1',
        streak: '—',
        stats: [
            { label: 'Activities joined', value: '1 of 5' },
            { label: 'Reactions received', value: 12 },
            { label: 'Coach feedback', value: 1 },
            { label: 'Last active', value: 'Yesterday' },
        ],
        history: [
            {
                activity: 'Storytelling Night',
                due: 'Oct 30',
                slot: '',
                status: 'Waitlisted',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Impromptu Monday',
                due: 'Nov 2',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Lightning Talks',
                due: 'Nov 6',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Persuasive Minute',
                due: 'Oct 14',
                slot: '#10',
                status: 'Published',
                reactions: 12,
                feedback: 'Received',
            },
        ],
    },
    'rey-bautista': {
        name: 'Rey Bautista',
        email: 'rey.b@outlook.com',
        city: 'Bocaue',
        bio: '',
        role: 'Member',
        status: 'Inactive',
        joined: 'Oct 5, 2026',
        joinedThrough: 'Invite link from Paolo Cruz',
        currentSlot: 'Storytelling Night · #11',
        waitlists: '',
        streak: '—',
        stats: [
            { label: 'Activities joined', value: '1 of 5' },
            { label: 'Reactions received', value: 0 },
            { label: 'Coach feedback', value: 0 },
            { label: 'Last active', value: '9 days ago' },
        ],
        history: [
            {
                activity: 'Storytelling Night',
                due: 'Oct 30',
                slot: '#11',
                status: 'No attempt yet',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Impromptu Monday',
                due: 'Nov 2',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
            {
                activity: 'Lightning Talks',
                due: 'Nov 6',
                slot: '',
                status: 'Not started',
                reactions: null,
                feedback: '',
            },
        ],
    },
};