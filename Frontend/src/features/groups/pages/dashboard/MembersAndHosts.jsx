// Members & hosts (/groups/:groupId/members): the staff invite link and staff join requests.
// Data from getStaffInvite() in members.api.js (docs/api-groups.md section 4).

import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { formatDay } from '../../../../lib/formatDate';
import useLoad from '../../../settings/useLoad';
import Panel from '../../components/Panel';
import ReviewStaffRequestModal from '../../components/ReviewStaffRequestModal';
import { declineJoinRequest, getStaffInvite } from '../../members.api';

/** The staff invite link, staff join requests, and the two kinds of invites. */
export default function MembersAndHosts() {
    const { group } = useOutletContext();
    const load = useCallback(() => getStaffInvite(group.id), [group.id]);
    const { data, setData, loading, error, reload } = useLoad(load);

    const [copied, setCopied] = useState(false);
    const [reviewing, setReviewing] = useState(null);
    const [declining, setDeclining] = useState(null);
    const [busy, setBusy] = useState(false);

    if (loading) {
        return <div role="status" aria-label="Loading" className="h-[320px] animate-pulse rounded-card bg-divider/60" />;
    }

    if (error) {
        return (
            <Panel className="text-center">
                <p className="text-sm font-semibold text-ink">Couldn’t load Members & hosts.</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={reload}>
                    Try again
                </Button>
            </Panel>
        );
    }

    /** Takes a handled request off the list. */
    function dropRequest(request) {
        setData((current) => ({ ...current, requests: current.requests.filter((item) => item.id !== request.id) }));
    }

    async function copyLink() {
        await navigator.clipboard?.writeText(data.invite_link);
        setCopied(true);
    }

    async function confirmDecline() {
        setBusy(true);
        try {
            await declineJoinRequest(group.id, declining.id);
            dropRequest(declining);
        } catch {
            reload();
        } finally {
            setBusy(false);
            setDeclining(null);
        }
    }

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <div className="flex flex-col gap-4">
                <Panel
                    title="Primary group link"
                    subtitle="Primary-group requests only. Assign each person a Co-Host or Coach role and at least one unit. Member requests stay inside each unit."
                >
                    <div className="mt-4 flex gap-2">
                        <input
                            readOnly
                            value={data.invite_link}
                            aria-label="Primary group link"
                            className="h-10 flex-1 rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none"
                        />
                        <Button size="sm" onClick={copyLink} className="h-10" disabled={!data.invite_link_active}>
                            {copied ? 'Copied' : 'Copy link'}
                        </Button>
                    </div>
                    <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-ink">
                        Code
                        <span className="rounded-full bg-canvas px-2.5 py-0.5 text-muted">{data.invite_code}</span>
                        {!data.invite_link_active && <span className="font-normal text-danger">Link is turned off</span>}
                    </p>
                </Panel>

                <Panel title="Primary-group requests">
                    {data.requests.length > 0 ? (
                        <table className="mt-3 w-full text-sm">
                            <thead>
                                <tr className="border-b border-divider text-left text-xs text-muted">
                                    <th className="py-2 font-normal">Person</th>
                                    <th className="py-2 font-normal">Asked to join as</th>
                                    <th className="py-2 font-normal">Sent</th>
                                    <th className="py-2">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.requests.map((request) => (
                                    <tr key={request.id} className="border-b border-divider last:border-b-0">
                                        <td className="py-3 text-ink">
                                            {request.name} · {request.email}
                                        </td>
                                        <td className="py-3 text-ink">Staff</td>
                                        <td className="py-3 text-muted">{formatDay(request.sent_at)}</td>
                                        <td className="py-3">
                                            <div className="flex justify-end gap-2">
                                                <Button variant="neutral" size="sm" onClick={() => setDeclining(request)}>
                                                    Decline
                                                </Button>
                                                <Button size="sm" onClick={() => setReviewing(request)}>
                                                    Review
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="mt-3 text-sm text-muted">No requests right now.</p>
                    )}
                </Panel>
            </div>

            <Panel title="Two kinds of invites">
                <dl className="mt-3 text-sm">
                    <div className="flex justify-between gap-3 border-b border-divider py-3">
                        <dt className="font-semibold text-ink">Primary group link</dt>
                        <dd className="text-muted">Staff</dd>
                    </div>
                    <div className="flex justify-between gap-3 py-3">
                        <dt className="font-semibold text-ink">Unit links</dt>
                        <dd className="text-muted">Members</dd>
                    </div>
                </dl>
                {data.units.length > 0 && (
                    <ul className="mb-3 flex flex-col gap-1 text-xs">
                        {data.units.map((unit) => (
                            <li key={unit.id} className="flex justify-between gap-3">
                                <span className="text-ink">{unit.name}</span>
                                <span className="text-muted tabular-nums">{unit.code}</span>
                            </li>
                        ))}
                    </ul>
                )}
                <Button to="../units" relative="path" variant="neutral" size="sm">
                    Go to Units
                </Button>
            </Panel>

            <ReviewStaffRequestModal
                groupId={group.id}
                request={reviewing}
                units={data.units.filter((unit) => unit.status !== 'archived')}
                onClose={() => setReviewing(null)}
                onApproved={(request) => {
                    dropRequest(request);
                    setReviewing(null);
                }}
            />

            <ConfirmDialog
                open={Boolean(declining)}
                title={`Decline ${declining?.name ?? ''}?`}
                confirmLabel="Decline"
                loading={busy}
                loadingText="Declining…"
                onConfirm={confirmDecline}
                onCancel={() => setDeclining(null)}
            >
                They won’t join the group. They can ask again with the link.
            </ConfirmDialog>
        </div>
    );
}