// Members (/groups/:groupId/members) for a Co-Host or Coach of a private group: the Members of their Units,
// and each Unit's join requests (a Co-Host approves them when the Primary Host allows it).
// From getStaffMembers() in members.api.js (docs/api-members.md section 1).

import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { formatShortDay } from '../../../home/dates';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import { timeAgo } from '../../components/timeAgo';
import { approveJoinRequest, declineJoinRequest, getStaffMembers } from '../../members.api';

export default function StaffMembers() {
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(() => getStaffMembers(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    const [busy, setBusy] = useState(null);
    const [declining, setDeclining] = useState(null);
    const [actionError, setActionError] = useState('');

    // The route's crumb says "Members & hosts" (the Primary Host's tab); this one is just "Members".
    useEffect(() => {
        setPageCrumb('Members');
        return () => setPageCrumb(null);
    }, [setPageCrumb]);

    async function run(requestId, action) {
        setBusy(requestId);
        setActionError('');
        try {
            await action();
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'That didn’t work. Try again.');
        } finally {
            setBusy(null);
            setDeclining(null);
            reload();
        }
    }

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the members">
            {data && (
                <div className="space-y-4">
                    <p className="rounded-xl bg-divider/50 px-4 py-3 text-xs text-ink">
                        Members of the Units you’re assigned to. Staff aren’t listed or ranked.
                        {data.can_approve
                            ? ' You approve people who ask to join these Units.'
                            : ' The Primary Host approves people who ask to join.'}
                    </p>
                    {actionError && <p className="text-xs text-danger">{actionError}</p>}

                    {data.units.length === 0 && (
                        <Panel className="py-10 text-center">
                            <p className="text-sm text-muted">You aren’t assigned to a Unit yet.</p>
                        </Panel>
                    )}

                    {data.units.map((unit) => (
                        <Panel key={unit.id} title={unit.name} subtitle={`${unit.members.length} members · code ${unit.code}`}>
                            {unit.requests.length > 0 && (
                                <div className="mt-3 rounded-xl bg-accent-soft p-3">
                                    <p className="text-xs font-semibold text-[#B84A0F]">
                                        Join requests · {unit.requests.length} waiting
                                    </p>
                                    <ul className="mt-2 space-y-2">
                                        {unit.requests.map((request) => (
                                            <li key={request.id} className="flex items-center gap-3 text-sm">
                                                <span className="flex-1 text-ink">
                                                    {request.name}
                                                    <span className="ml-2 text-xs text-muted">{timeAgo(request.sent_at)}</span>
                                                </span>
                                                {data.can_approve && (
                                                    <>
                                                        <Button
                                                            variant="neutral"
                                                            size="sm"
                                                            disabled={busy === request.id}
                                                            onClick={() => setDeclining({ request, unit })}
                                                        >
                                                            Decline
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            loading={busy === request.id}
                                                            onClick={() => run(request.id, () => approveJoinRequest(group.id, request.id))}
                                                        >
                                                            Approve
                                                        </Button>
                                                    </>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {unit.members.length > 0 ? (
                                <table className="mt-3 w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-divider text-left text-xs text-muted">
                                            <th className="py-2 font-normal">Member</th>
                                            <th className="w-32 py-2 font-normal">Joined</th>
                                            <th className="w-24 py-2 font-normal">Done</th>
                                            <th className="w-24 py-2 text-right font-normal">Average</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {unit.members.map((member) => (
                                            <tr key={member.id} className="border-b border-divider last:border-b-0">
                                                <td className="py-2.5 text-ink">{member.name}</td>
                                                <td className="py-2.5 text-ink">{formatShortDay(member.joined_at)}</td>
                                                <td className="py-2.5 text-ink tabular-nums">
                                                    {member.done} of {member.total}
                                                </td>
                                                <td className="py-2.5 text-right font-semibold text-ink tabular-nums">
                                                    {member.average ?? '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="mt-3 text-sm text-muted">No Members yet.</p>
                            )}
                        </Panel>
                    ))}
                </div>
            )}

            <ConfirmDialog
                open={Boolean(declining)}
                title={`Decline ${declining?.request.name}?`}
                confirmLabel="Decline"
                loading={Boolean(busy)}
                loadingText="Declining…"
                onConfirm={() => run(declining.request.id, () => declineJoinRequest(group.id, declining.request.id))}
                onCancel={() => setDeclining(null)}
            >
                They won’t join {declining?.unit.name}. They can ask again with its code.
            </ConfirmDialog>
        </PageState>
    );
}
