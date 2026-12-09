// FRONTEND ONLY: Laravel isn't connected yet (report.api.js answers from report.mock.js). Solo Practice · Recording
// saved (/practice/:sessionId/saved), right after "Finish" in the recording room:
// - Preview the first 30 seconds (stream-only; the full recording plays after evaluation)
// - Send for evaluation → the Evaluating page · Discard recording (asks first; it can't be undone)
// A recording that was already sent opens the Evaluating page (or its report) instead.

import { useCallback, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import PageHead from '../report/PageHead';
import { discardRecording, getRecording, sendForEvaluation } from '../report/report.api';
import { clock, MODE_SHORT } from '../report/reportText';
import StreamPlayer from '../report/StreamPlayer';

export default function PracticeSaved() {
    const { sessionId } = useParams();
    const load = useCallback(() => getRecording(sessionId), [sessionId]);
    const { data: recording, loading, error, reload } = useLoad(load);

    if (error?.response?.status === 404) return <Navigate to="/practice" replace />;
    if (recording?.status === 'processing' || recording?.status === 'failed') {
        return <Navigate to={`/practice/${sessionId}/evaluating`} replace />;
    }
    if (recording?.status === 'evaluated') return <Navigate to={`/practice/${sessionId}/report`} replace />;

    return (
        <section>
            <LoadState loading={loading} error={error} onRetry={reload}>
                {recording && <Saved recording={recording} />}
            </LoadState>
        </section>
    );
}

function Saved({ recording }) {
    const navigate = useNavigate();
    const id = recording.session_id;
    const [sending, setSending] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [discarding, setDiscarding] = useState(false);
    const [failed, setFailed] = useState(null);

    async function send() {
        setSending(true);
        setFailed(null);
        try {
            await sendForEvaluation(id);
            navigate(`/practice/${id}/evaluating`, { replace: true });
        } catch {
            setSending(false);
            setFailed('We couldn’t send it for evaluation. Check your connection and try again; your recording is still saved.');
        }
    }

    async function discard() {
        setDiscarding(true);
        try {
            await discardRecording(id);
            navigate('/practice', { replace: true });
        } catch {
            setDiscarding(false);
            setConfirming(false);
            setFailed('We couldn’t discard the recording. Try again.');
        }
    }

    return (
        <>
            <title>{`Recording saved · ${recording.title} · Khameo`}</title>
            <PageHead
                crumbs={[{ label: 'Solo Practice', to: '/practice' }, { label: recording.title }, { label: 'Review' }]}
                title="Recording saved"
                subtitle={`${recording.title} · ${clock(recording.length_ms)} · ${MODE_SHORT[recording.mode]}`}
                status={{ tone: 'success', icon: Check, label: 'Saved' }}
            />

            {failed && (
                <Alert variant="error" className="mt-5">
                    {failed}
                </Alert>
            )}

            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.6fr)]">
                <section className="rounded-card border border-divider bg-white p-5">
                    <h2 className="text-lg tracking-[-0.01em] text-ink">Preview the first 30 seconds</h2>
                    <p className="mt-2 text-[13px] text-muted">
                        The full recording plays after evaluation. Recordings are stream-only and can’t be downloaded.
                    </p>
                    <StreamPlayer
                        className="mt-4"
                        url={recording.preview?.url}
                        durationMs={Math.min(recording.preview?.seconds ?? 30, recording.length_ms / 1000) * 1000}
                        label="the first 30 seconds"
                    />
                </section>

                <section className="rounded-card border border-divider bg-white p-5">
                    <h2 className="text-lg tracking-[-0.01em] text-ink">Next step</h2>
                    <p className="mt-2 text-[13px] text-muted">Audio is sent to an AI service only to evaluate it.</p>
                    <Button className="mt-4 w-full" loading={sending} loadingText="Sending…" onClick={send}>
                        <Sparkles aria-hidden="true" className="size-4" />
                        Send for evaluation
                    </Button>
                    <Button
                        variant="ghostBrand"
                        className="mt-3 w-full"
                        disabled={sending}
                        onClick={() => setConfirming(true)}
                    >
                        Discard recording
                    </Button>
                </section>
            </div>

            <ConfirmDialog
                open={confirming}
                title="Discard this recording?"
                confirmLabel="Discard"
                cancelLabel="Keep recording"
                loading={discarding}
                loadingText="Discarding…"
                onConfirm={discard}
                onCancel={() => setConfirming(false)}
            >
                {recording.title} ({clock(recording.length_ms)}) will be deleted. This can’t be undone.
            </ConfirmDialog>
        </>
    );
}
