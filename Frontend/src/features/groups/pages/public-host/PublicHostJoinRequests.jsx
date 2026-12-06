// Join requests of a public group (/groups/:groupId/members/requests): people who used the invite link and are
// waiting. Only the Primary Host admits them. From getPublicJoinRequests() in public.api.js, approved or
// declined with members.api.js (docs/api-groups.md section 5).

import { useCallback, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { timeAgo } from '../../components/timeAgo';
import { approveJoinRequest, declineJoinRequest } from '../../members.api';
import { getPublicJoinRequests } from '../../public.api';

export default function PublicHostJoinRequests() {
    const { group } = useOutletContext();
    const load = useCallback(() => getPublicJoinRequests(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);
    // `{ [requestId]: 'approved' | 'declined' }` for requests answered on this screen.
    const [decisions, setDecisions] = useState({});
    const [busy, setBusy] = useState(null);
    const [declining, setDeclining] = useState(null);
    const [actionError, setActionError] = useState('');

    async function decide(request, decision) {
        setBusy(request.id);
        setActionError('');
        try {
            if (decision === 'approved') await approveJoinRequest(group.id, request.id);
            else await declineJoinRequest(group.id, request.id);
            setDecisions((current) => ({ ...current, [request.id]: decision }));
        } catch (failure) {
            setActionError(failure.response?.data?.message ?? 'That didn’t work. Try again.');
        } finally {
            setBusy(null);
            setDeclining(null);
        }
    }

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="the join requests">
            {data && (
                <div className="space-y-4">
                    <Link
                        to={`/groups/${group.id}/members`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
                    >
                        <ChevronLeft aria-hidden="true" className="size-3.5" />
                        All members
                    </Link>

                    <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                        Members join only through your one invite link
                        {data.invite_link_active ? '' : ' (it’s turned off right now)'}. Only you, the Primary Host, admit
                        them. Co-Hosts and Coaches can’t.
                    </p>
                    {actionError && <p className="text-xs text-danger">{actionError}</p>}

                    <Panel
                        title={`Joined with your invite link · ${data.requests.filter((request) => !decisions[request.id]).length} waiting`}
                    >
                        {data.requests.length > 0 ? (
                            <table className="mt-3 w-full text-left text-sm">
                                <thead className="text-xs text-muted">
                                    <tr className="border-t border-divider">
                                        <th className="py-2.5 font-normal">Person</th>
                                        <th className="py-2.5 font-normal">Message</th>
                                        <th className="w-20 py-2.5 font-normal">Sent</th>
                                        <th className="w-44 py-2.5">
                                            <span className="sr-only">Actions</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.requests.map((request) => (
                                        <tr key={request.id} className="border-t border-divider">
                                            <td className="py-3.5 text-ink">
                                                {request.name}
                                                <span className="block text-xs text-muted">{request.email}</span>
                                            </td>
                                            <td className="py-3.5 text-xs text-muted">{request.message || '—'}</td>
                                            <td className="py-3.5 text-xs text-muted">{timeAgo(request.sent_at)}</td>
                                            <td className="py-3.5 text-right">
                                                {decisions[request.id] ? (
                                                    <Pill tone={decisions[request.id] === 'approved' ? 'success' : 'neutral'}>
                                                        {decisions[request.id] === 'approved' ? 'Approved' : 'Declined'}
                                                    </Pill>
                                                ) : (
                                                    <span className="inline-flex gap-2">
                                                        <Button
                                                            variant="neutral"
                                                            size="sm"
                                                            disabled={busy === request.id}
                                                            aria-label={`Decline ${request.name}`}
                                                            onClick={() => setDeclining(request)}
                                                        >
                                                            Decline
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            loading={busy === request.id}
                                                            aria-label={`Approve ${request.name}`}
                                                            onClick={() => decide(request, 'approved')}
                                                        >
                                                            Approve
                                                        </Button>
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="mt-3 text-sm text-muted">Nobody is waiting. Share your invite link from Settings → Access.</p>
                        )}
                    </Panel>
                </div>
            )}

            <ConfirmDialog
                open={Boolean(declining)}
                title={`Decline ${declining?.name}?`}
                confirmLabel="Decline"
                loading={Boolean(busy)}
                loadingText="Declining…"
                onConfirm={() => decide(declining, 'declined')}
                onCancel={() => setDeclining(null)}
            >
                They won’t join the group. They can ask again with your invite link.
            </ConfirmDialog>
        </PageState>
    );
}
