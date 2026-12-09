// One Unit's page (/groups/:groupId/units/:unitId): from getUnit() in units.api.js (docs/api-units.md section 3),
// with its activities and leaderboard. The Primary Host manages it; its Co-Hosts and Coaches see it, and a
// Co-Host approves its join requests when allowed (`unit.can`).

import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { formatDay } from '../../../../lib/formatDate';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import ActivityCard from '../../components/ActivityCard';
import ChangeUnitStaffModal from '../../components/ChangeUnitStaffModal';
import { activityBar, activityDateLine, activityProgressText } from '../../components/activityStates';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import UnitInviteModal from '../../components/UnitInviteModal';
import { STAFF_ROLE_LABELS, UNIT_STATUS, namesOrDash } from '../../components/unitStatus';
import { approveJoinRequest, declineJoinRequest } from '../../members.api';
import { getUnit, removeUnitMember, updateUnit } from '../../units.api';

const VIEWS = ['members', 'activities', 'leaderboard'];

const VIEW_LABELS = { members: 'Members', activities: 'Activities', leaderboard: 'Leaderboard' };

/** A Unit: its details, join requests, members, staff, activities and leaderboard. */
export default function UnitDetail() {
    const { unitId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const [searchParams] = useSearchParams();

    const load = useCallback(() => getUnit(group.id, unitId), [group.id, unitId]);
    const { data: unit, setData: setUnit, loading, error, reload } = useLoad(load);

    // Show "Units / BSIT 4-A" in the breadcrumb while this page is open.
    useEffect(() => {
        setPageCrumb(`Units / ${unit?.name ?? 'Unit'}`);
        return () => setPageCrumb(null);
    }, [unit?.name, setPageCrumb]);

    if (loading) {
        return <div role="status" aria-label="Loading" className="h-[320px] animate-pulse rounded-card bg-divider/60" />;
    }

    if (error) {
        const missing = error.response?.status === 404;
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm font-semibold text-ink">{missing ? 'Unit not found' : 'Couldn’t load this Unit.'}</p>
                <div className="mt-4 flex justify-center gap-2">
                    <Button to=".." relative="path" variant="secondary" size="sm">
                        Back to Units
                    </Button>
                    {!missing && (
                        <Button size="sm" onClick={reload}>
                            Try again
                        </Button>
                    )}
                </div>
            </Panel>
        );
    }

    return (
        <UnitView
            group={group}
            unit={unit}
            setUnit={setUnit}
            reload={reload}
            initialView={VIEWS.includes(searchParams.get('view')) ? searchParams.get('view') : 'members'}
        />
    );
}

/** The page itself, once the Unit is loaded. `initialView` comes from ?view= in the URL. */
function UnitView({ group, unit, setUnit, reload, initialView }) {
    const [view, setView] = useState(initialView);
    const [inviting, setInviting] = useState(false);
    const [changingStaff, setChangingStaff] = useState(false);
    // { kind: 'decline' | 'remove' | 'status', item, title, body, label }
    const [confirming, setConfirming] = useState(null);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');

    const status = UNIT_STATUS[unit.status];
    const newActivityTo = `/groups/${group.id}/activities/new`;
    const canManage = unit.can?.manage ?? false;
    const canApprove = canManage || (unit.can?.approve_requests ?? false);
    const canCreate = Boolean(group.permissions.create_activities);

    /** Runs a change, then shows the fresh Unit. Any failure reloads the page's data. */
    async function run(change) {
        setBusy(true);
        setActionError('');
        try {
            const updated = await change();
            // PATCH and staff changes answer the Unit without its activities and leaderboard, so keep those.
            if (updated) {
                setUnit((current) => ({
                    ...current,
                    ...updated,
                    members: current.members,
                    activities: current.activities,
                    leaderboard: current.leaderboard,
                }));
            } else {
                reload();
            }
        } catch {
            setActionError('That didn’t work. The page was refreshed; try again.');
            reload();
        } finally {
            setBusy(false);
            setConfirming(null);
        }
    }

    function approve(request) {
        run(() => approveJoinRequest(group.id, request.id).then(() => null));
    }

    function confirmAction() {
        const { kind, item } = confirming;
        if (kind === 'decline') run(() => declineJoinRequest(group.id, item.id).then(() => null));
        if (kind === 'remove') run(() => removeUnitMember(group.id, unit.id, item.id).then(() => null));
        if (kind === 'status') run(() => updateUnit(group.id, unit.id, { status: item }));
    }

    const facts = [
        ['Code', unit.code],
        ['Members', unit.members.length],
        ['Coach', namesOrDash(unit.staff.filter((person) => person.role === 'coach').map((person) => person.name))],
        ['Co-Host', namesOrDash(unit.staff.filter((person) => person.role === 'co_host').map((person) => person.name))],
        ['Created', formatDay(unit.created_at)],
    ];

    return (
        <>
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                    <h2 className="text-2xl leading-tight text-ink">{unit.name}</h2>
                    <Pill tone={status.tone}>{status.label}</Pill>
                </div>
                {canManage && (
                <div className="flex gap-2">
                    <Button size="sm" onClick={() => setInviting(true)} disabled={unit.status !== 'active'}>
                        Invite members
                    </Button>
                    {unit.status === 'active' ? (
                        <Button
                            variant="neutral"
                            size="sm"
                            onClick={() =>
                                setConfirming({
                                    kind: 'status',
                                    item: 'closed',
                                    title: `Close ${unit.name}?`,
                                    body: 'Its code stops working, so nobody new can ask to join. Members stay. You can reopen it anytime.',
                                    label: 'Close Unit',
                                })
                            }
                        >
                            Close Unit
                        </Button>
                    ) : (
                        <Button variant="neutral" size="sm" onClick={() => run(() => updateUnit(group.id, unit.id, { status: 'active' }))}>
                            Reopen Unit
                        </Button>
                    )}
                    {unit.status !== 'archived' && (
                        <Button
                            variant="neutral"
                            size="sm"
                            onClick={() =>
                                setConfirming({
                                    kind: 'status',
                                    item: 'archived',
                                    title: `Archive ${unit.name}?`,
                                    body: 'It moves to Archived and its code stops working. Members and history stay. You can reopen it anytime.',
                                    label: 'Archive',
                                })
                            }
                        >
                            Archive
                        </Button>
                    )}
                </div>
                )}
            </div>

            {unit.description && <p className="mt-3 text-xs text-muted">{unit.description}</p>}
            {actionError && <p className="mt-3 text-xs text-danger">{actionError}</p>}

            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
                {facts.map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="text-sm font-semibold text-ink">{value}</dd>
                    </div>
                ))}
            </dl>

            <div className="mt-4 flex gap-2">
                {VIEWS.map((item) => (
                    <button
                        key={item}
                        type="button"
                        aria-pressed={view === item}
                        onClick={() => setView(item)}
                        className={cn(
                            'h-8 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                            view === item ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-canvas',
                        )}
                    >
                        {VIEW_LABELS[item]}
                        {item === 'members' && unit.requests.length > 0 && ` · ${unit.requests.length} waiting`}
                    </button>
                ))}
            </div>

            <div className="mt-4 flex flex-col gap-4">
                {view === 'members' && (
                    <>
                        <JoinRequests
                            unit={unit}
                            canApprove={canApprove}
                            busy={busy}
                            onApprove={approve}
                            onDecline={(request) =>
                                setConfirming({
                                    kind: 'decline',
                                    item: request,
                                    title: `Decline ${request.name}?`,
                                    body: 'They won’t join this Unit. They can ask again with its code.',
                                    label: 'Decline',
                                })
                            }
                        />
                        <MemberList
                            unit={unit}
                            canRemove={canManage}
                            onRemove={(member) =>
                                setConfirming({
                                    kind: 'remove',
                                    item: member,
                                    title: `Remove ${member.name}?`,
                                    body: `They leave ${unit.name} and the group. They can ask to join again with the Unit’s code.`,
                                    label: 'Remove',
                                })
                            }
                        />
                        <StaffList staff={unit.staff} canChange={canManage} onChange={() => setChangingStaff(true)} />
                    </>
                )}
                {view === 'activities' &&
                    (unit.activities.length > 0 ? (
                        <>
                            <div className="grid grid-cols-3 gap-4">
                                {unit.activities.map((activity) => (
                                    <ActivityCard
                                        key={activity.id}
                                        activity={{
                                            ...activity,
                                            ...activityBar(activity),
                                            date: activityDateLine(activity),
                                            subtitle: activity.results_published ? 'Results published for this Unit' : unit.name,
                                            progressText: activityProgressText(activity),
                                        }}
                                        action={
                                            canManage && activity.state === 'scheduled'
                                                ? { label: 'Edit', to: `/groups/${group.id}/activities/${activity.id}/setup` }
                                                : { label: 'View', to: `/groups/${group.id}/activities/${activity.id}` }
                                        }
                                    />
                                ))}
                            </div>
                            {canCreate && (
                                <Button to={newActivityTo} size="sm" className="self-start">
                                    Assign a new activity
                                </Button>
                            )}
                        </>
                    ) : (
                        <Panel className="py-10 text-center">
                            <p className="text-sm font-semibold text-ink">No activities for this Unit yet</p>
                            <p className="mt-1 text-sm text-muted">Activities you assign to {unit.name} show up here.</p>
                            {canCreate && (
                                <Button to={newActivityTo} size="sm" className="mt-4">
                                    Assign a new activity to this unit
                                </Button>
                            )}
                        </Panel>
                    ))}
                {view === 'leaderboard' && <Leaderboard unit={unit} />}
            </div>

            <UnitInviteModal unit={inviting ? unit : null} onClose={() => setInviting(false)} />
            <ChangeUnitStaffModal
                groupId={group.id}
                unit={unit}
                open={changingStaff}
                onClose={() => setChangingStaff(false)}
                onSaved={(updated) => {
                    setUnit((current) => ({ ...current, staff: updated.staff }));
                    setChangingStaff(false);
                }}
            />
            <ConfirmDialog
                open={Boolean(confirming)}
                title={confirming?.title}
                confirmLabel={confirming?.label}
                variant={confirming?.kind === 'status' && confirming.item === 'closed' ? 'primary' : 'danger'}
                loading={busy}
                loadingText="Saving…"
                onConfirm={confirmAction}
                onCancel={() => setConfirming(null)}
            >
                {confirming?.body}
            </ConfirmDialog>
        </>
    );
}

/** People waiting to join this Unit with its code. */
function JoinRequests({ unit, canApprove, busy, onApprove, onDecline }) {
    return (
        <Panel title={`Join requests · ${unit.name}`}>
            {unit.requests.length > 0 ? (
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-b border-divider text-left text-xs text-muted">
                            <th className="py-2 font-normal">Person</th>
                            <th className="py-2 font-normal">Joined with</th>
                            <th className="py-2 font-normal">Sent</th>
                            <th className="py-2">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {unit.requests.map((request) => (
                            <tr key={request.id} className="border-b border-divider last:border-b-0">
                                <td className="py-3 text-ink">
                                    {request.name} · {request.email}
                                </td>
                                <td className="py-3 text-ink">Unit code {unit.code}</td>
                                <td className="py-3 text-muted">{formatDay(request.sent_at)}</td>
                                <td className="py-3">
                                    {canApprove && (
                                    <div className="flex justify-end gap-2">
                                        <Button variant="neutral" size="sm" disabled={busy} onClick={() => onDecline(request)}>
                                            Decline
                                        </Button>
                                        <Button size="sm" disabled={busy} onClick={() => onApprove(request)}>
                                            Approve
                                        </Button>
                                    </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="mt-3 text-sm text-muted">No join requests right now.</p>
            )}
        </Panel>
    );
}

/** Everyone who joined the Unit as a Member. */
function MemberList({ unit, canRemove, onRemove }) {
    return (
        <Panel title="Members" subtitle={`Everyone who joined with ${unit.code}.`}>
            {unit.members.length > 0 ? (
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-b border-divider text-left text-xs text-muted">
                            <th className="py-2 font-normal">Member</th>
                            <th className="py-2 font-normal">Joined</th>
                            <th className="py-2 text-right font-normal">Done</th>
                            <th className="py-2 text-right font-normal">Average</th>
                            <th className="py-2">
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {unit.members.map((member) => (
                            <tr key={member.id} className="border-b border-divider last:border-b-0">
                                <td className="py-3 text-ink">{member.name}</td>
                                <td className="py-3 text-muted">{formatDay(member.joined_at)}</td>
                                <td className="py-3 text-right text-ink tabular-nums">
                                    {member.done} / {unit.activities.filter((activity) => activity.state !== 'scheduled').length}
                                </td>
                                <td className="py-3 text-right font-semibold text-ink tabular-nums">{member.average ?? '—'}</td>
                                <td className="py-3 pl-4 text-right">
                                    {canRemove && (
                                        <button
                                            type="button"
                                            onClick={() => onRemove(member)}
                                            className="text-xs font-semibold text-brand hover:underline"
                                        >
                                            Remove
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="mt-3 text-sm text-muted">No Members yet. Share the Unit’s code to invite them.</p>
            )}
        </Panel>
    );
}

/** Members ranked by the average of their published results. Staff aren't ranked. */
function Leaderboard({ unit }) {
    return (
        <Panel title="Leaderboard" subtitle="Ranked by average of published results. Rankings are for this Unit only.">
            {unit.leaderboard.length > 0 ? (
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-b border-divider text-left text-xs text-muted">
                            <th className="w-12 py-2 font-normal">Rank</th>
                            <th className="py-2 font-normal">Member</th>
                            <th className="py-2 text-right font-normal">Graded</th>
                            <th className="py-2 text-right font-normal">Average</th>
                        </tr>
                    </thead>
                    <tbody>
                        {unit.leaderboard.map((entry) => (
                            <tr key={entry.member_id} className="border-b border-divider last:border-b-0">
                                <td className={cn('py-2.5 font-semibold', entry.rank <= 3 ? 'text-accent' : 'text-muted')}>
                                    {entry.rank}
                                </td>
                                <td className="py-2.5 text-ink">{entry.name}</td>
                                <td className="py-2.5 text-right text-muted tabular-nums">{entry.graded}</td>
                                <td className="py-2.5 text-right font-semibold text-ink tabular-nums">{entry.average}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="mt-3 text-sm text-muted">No published results yet. The ranking appears once you publish them.</p>
            )}
        </Panel>
    );
}

/** The Co-Hosts and Coaches assigned to this Unit. */
function StaffList({ staff, canChange, onChange }) {
    return (
        <Panel title="Staff for this Unit" subtitle="Assign or change hosts anytime. Staff aren’t ranked.">
            {staff.length > 0 ? (
                <dl className="mt-3 divide-y divide-divider text-sm">
                    {staff.map((person) => (
                        <div key={person.id} className="grid grid-cols-[200px_1fr] gap-4 py-2.5">
                            <dt className="font-semibold text-ink">{person.name}</dt>
                            <dd className="text-xs text-muted">{STAFF_ROLE_LABELS[person.role]}</dd>
                        </div>
                    ))}
                </dl>
            ) : (
                <p className="mt-3 text-sm text-muted">No staff assigned yet.</p>
            )}
            {canChange && (
                <Button variant="neutral" size="sm" className="mt-3" onClick={onChange}>
                    Change staff
                </Button>
            )}
        </Panel>
    );
}
