// FRONTEND ONLY: no backend yet (every change calls privateSettings.api.js, which answers from sample data).
// Settings / Danger zone for the Primary Host of a private group (/groups/:groupId/settings/danger):
// request deletion, and transfer ownership (confirm with the group name, then pick the new owner).

import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { formatLongDate } from '../../../home/dates';
import LoadState from '../../../settings/components/LoadState';
import useLoad from '../../../settings/useLoad';
import PrivateSettingsNav from './PrivateSettingsNav';
import { cancelDeletion, cancelTransfer, getDangerZone, requestDeletion } from './privateSettings.api';
import TransferOwnership from './TransferOwnership';

const TRANSFER_STATUS = {
    waiting: { label: 'Waiting for reply', tone: 'warning' },
    declined: { label: 'Declined: you stay owner', tone: 'danger' },
};

export default function PrivateDangerZone() {
    const { groupId } = useParams();
    const load = useCallback(() => getDangerZone(groupId), [groupId]);
    const { data: danger, setData, loading, error, reload } = useLoad(load);
    const [busy, setBusy] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);

    async function save(request) {
        setBusy(true);
        setSaveFailed(false);
        try {
            setData(await request());
        } catch {
            setSaveFailed(true);
        } finally {
            setBusy(false);
            setConfirmDelete(false);
        }
    }

    const waiting = danger?.transfers.some((transfer) => transfer.status === 'waiting');

    return (
        <div className="grid grid-cols-[260px_1fr] items-start gap-4">
            <PrivateSettingsNav />

            <div>
                <LoadState loading={loading} error={error} onRetry={reload}>
                    {danger && (
                        <div className="space-y-4">
                            {saveFailed && <Alert variant="error">That didn’t go through. Try again.</Alert>}

                            <Panel
                                title="Delete permanently"
                                subtitle="Needs a waiting period and a separate confirmation."
                            >
                                {danger.deletion ? (
                                    <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-[#FBE4E2] px-4 py-3">
                                        <p className="text-xs text-danger">
                                            Deletion requested. The group is deleted on{' '}
                                            <strong>{formatLongDate(danger.deletion.deletes_at)}</strong> unless you
                                            cancel.
                                        </p>
                                        <Button
                                            variant="neutral"
                                            size="sm"
                                            disabled={busy}
                                            onClick={() => save(() => cancelDeletion(groupId))}
                                        >
                                            Cancel deletion
                                        </Button>
                                    </div>
                                ) : (
                                    <Button
                                        variant="neutral"
                                        size="sm"
                                        className="mt-4 text-danger"
                                        onClick={() => setConfirmDelete(true)}
                                    >
                                        Request deletion
                                    </Button>
                                )}
                            </Panel>

                            <Panel title="Transfer ownership" subtitle="Choose a verified Host who accepts.">
                                {danger.transfers.length > 0 && (
                                    <ul className="mt-3 divide-y divide-divider border-t border-divider">
                                        {danger.transfers.map((transfer) => (
                                            <li key={transfer.id} className="flex items-center gap-3 py-2.5 text-xs">
                                                <span className="flex-1 text-ink">{transfer.host.name}</span>
                                                {transfer.status === 'waiting' && (
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => save(() => cancelTransfer(groupId, transfer.id))}
                                                        className="font-semibold text-brand hover:underline disabled:opacity-50"
                                                    >
                                                        Cancel request
                                                    </button>
                                                )}
                                                <Pill tone={TRANSFER_STATUS[transfer.status].tone}>
                                                    {TRANSFER_STATUS[transfer.status].label}
                                                </Pill>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Button
                                    variant="neutral"
                                    size="sm"
                                    className="mt-4"
                                    disabled={waiting}
                                    onClick={() => setTransferOpen(true)}
                                >
                                    Choose a new owner
                                </Button>
                                {waiting && (
                                    <p className="mt-2 text-[11px] text-muted">
                                        Cancel the waiting request first to choose someone else.
                                    </p>
                                )}
                            </Panel>
                        </div>
                    )}
                </LoadState>
            </div>

            <ConfirmDialog
                open={confirmDelete}
                title="Request deletion?"
                confirmLabel="Request deletion"
                loading={busy}
                loadingText="Requesting…"
                onConfirm={() => save(() => requestDeletion(groupId))}
                onCancel={() => setConfirmDelete(false)}
            >
                {danger?.group_name} is deleted after a 14-day waiting period, with all its activities, submissions and
                recordings. Members are told now, and you can cancel any time before then.
            </ConfirmDialog>

            {danger && (
                <TransferOwnership
                    open={transferOpen}
                    groupId={groupId}
                    danger={danger}
                    onClose={() => setTransferOpen(false)}
                    onSent={(updated) => {
                        setData(updated);
                        setTransferOpen(false);
                    }}
                />
            )}
        </div>
    );
}