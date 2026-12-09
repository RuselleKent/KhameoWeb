// FRONTEND ONLY: Laravel isn't connected yet (report.api.js answers from report.mock.js). Solo Practice ·
// Evaluating (/practice/:sessionId/evaluating), after "Send for evaluation":
// - The 3 steps (upload, transcribe, score), checked every 2 seconds. When the report is ready it opens by itself.
// - You can leave: the recording stays saved and the report shows up in your history.
// - Failed: why, what to try, Retry evaluation / Record again. A retry that fails again says so in a pop-up.

import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, LoaderCircle, Mic, RefreshCw } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { cn } from '../../../lib/utils';
import LoadState from '../../settings/components/LoadState';
import useLoad from '../../settings/useLoad';
import PageHead from '../report/PageHead';
import { getEvaluation, getRecording, retryEvaluation } from '../report/report.api';
import { clock, FAILURES, STEPS, when } from '../report/reportText';

const POLL_MS = 2000;

export default function PracticeEvaluating() {
    const { sessionId } = useParams();
    const load = useCallback(() => getRecording(sessionId), [sessionId]);
    const { data: recording, loading, error, reload } = useLoad(load);

    if (error?.response?.status === 404) return <Navigate to="/practice" replace />;
    if (recording?.status === 'saved') return <Navigate to={`/practice/${sessionId}/saved`} replace />;

    return (
        <section>
            <LoadState loading={loading} error={error} onRetry={reload}>
                {recording && <Evaluating recording={recording} />}
            </LoadState>
        </section>
    );
}

function Evaluating({ recording }) {
    const navigate = useNavigate();
    const id = recording.session_id;
    const [evaluation, setEvaluation] = useState(null);
    const [check, setCheck] = useState(0); // bumps to check again
    const [offline, setOffline] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [failedAgain, setFailedAgain] = useState(false);
    const [retried, setRetried] = useState(false); // a retry was started from this page

    // Check now, then every 2 seconds while it's processing.
    useEffect(() => {
        let active = true;
        let timer = null;
        getEvaluation(id)
            .then((next) => {
                if (!active) return;
                setOffline(false);
                setEvaluation(next);
                if (next.status === 'evaluated') navigate(`/practice/${id}/report`, { replace: true });
                else if (next.status === 'processing') timer = setTimeout(() => setCheck((count) => count + 1), POLL_MS);
                else if (next.status === 'failed' && retried) setFailedAgain(true);
            })
            .catch(() => {
                if (!active) return;
                setOffline(true);
                timer = setTimeout(() => setCheck((count) => count + 1), POLL_MS * 2);
            });
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [id, check, navigate, retried]);

    async function retry() {
        setFailedAgain(false);
        setRetrying(true);
        try {
            const next = await retryEvaluation(id);
            setEvaluation(next);
            setRetried(true);
            setCheck((count) => count + 1);
        } catch {
            setOffline(true);
        } finally {
            setRetrying(false);
        }
    }

    const crumbs = [{ label: 'Solo Practice', to: '/practice' }, { label: recording.title }];
    if (!evaluation) {
        return (
            <PageHead
                crumbs={[...crumbs, { label: 'Evaluating' }]}
                title="Evaluating your session"
                subtitle={`${recording.title} · ${when(recording.recorded_at)} · ${clock(recording.length_ms)}`}
            />
        );
    }

    const offlineAlert = offline && (
        <Alert variant="warning" className="mt-5">
            We can’t reach the server right now. We’ll keep checking; your recording is still saved.
        </Alert>
    );

    if (evaluation.status === 'failed') {
        const failure = FAILURES[evaluation.failure?.code] ?? FAILURES.service;
        return (
            <>
                <title>{`Evaluation failed · ${recording.title} · Khameo`}</title>
                <PageHead
                    crumbs={[...crumbs, { label: `Attempt ${recording.attempt}` }]}
                    title="We couldn’t evaluate this one"
                    subtitle={`${recording.title} · Attempt ${recording.attempt} · ${when(recording.recorded_at)}. ${failure.reason} Your recording is still saved.`}
                    status={{ tone: 'danger', icon: RefreshCw, label: 'Evaluation failed' }}
                />
                {offlineAlert}
                <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.6fr)]">
                    <section className="rounded-card border border-divider bg-white p-5">
                        <h2 className="text-lg tracking-[-0.01em] text-ink">Try this</h2>
                        <ul className="mt-4 space-y-5">
                            {failure.tips.map(({ icon: Icon, title, detail }) => (
                                <li key={title} className="flex items-center gap-3">
                                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                                        <Icon aria-hidden="true" className="size-4" />
                                    </span>
                                    <span>
                                        <span className="block text-sm font-semibold text-ink">{title}</span>
                                        <span className="block text-[13px] text-muted">{detail}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                    <section className="rounded-card border border-divider bg-white p-5">
                        <h2 className="text-lg tracking-[-0.01em] text-ink">What next</h2>
                        <Button className="mt-4 w-full" loading={retrying} loadingText="Retrying…" onClick={retry}>
                            <RefreshCw aria-hidden="true" className="size-4" />
                            Retry evaluation
                        </Button>
                        <Button variant="neutral" className="mt-3 w-full" to={`/practice/${id}/mic-check`}>
                            <Mic aria-hidden="true" className="size-4" />
                            Record again
                        </Button>
                        <Button variant="ghostBrand" className="mt-3 w-full" to="/practice">
                            Back to Solo Practice
                        </Button>
                    </section>
                </div>
                <ConfirmDialog
                    open={failedAgain}
                    title="Evaluation failed again"
                    confirmLabel="Retry evaluation"
                    cancelLabel="Not now"
                    variant="primary"
                    loading={retrying}
                    loadingText="Retrying…"
                    onConfirm={retry}
                    onCancel={() => setFailedAgain(false)}
                >
                    We still could not score your attempt. Your recording is safe. You can try once more or come back
                    later; failed attempts stay in your history.
                </ConfirmDialog>
            </>
        );
    }

    // Processing (or just sent).
    const current = Math.max(1, evaluation.step_number);
    const step = STEPS[current - 1];
    const minutes = Math.ceil(evaluation.seconds_left / 60);
    const left =
        evaluation.seconds_left <= 30 ? 'A few seconds left' : `About ${minutes} minute${minutes === 1 ? '' : 's'} left`;

    return (
        <>
            <title>{`Evaluating · ${recording.title} · Khameo`}</title>
            <PageHead
                crumbs={[...crumbs, { label: 'Evaluating' }]}
                title="Evaluating your session"
                subtitle={`${recording.title} · ${when(recording.recorded_at)} · ${clock(recording.length_ms)}`}
                status={{ tone: 'warning', icon: Clock, label: 'Processing' }}
            />
            {offlineAlert}
            <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.6fr)]">
                <section className="rounded-card border border-divider bg-white p-5" aria-live="polite">
                    <h2 className="text-lg tracking-[-0.01em] text-ink">
                        Step {current} of {evaluation.total_steps} · {step.active}
                    </h2>
                    <p className="mt-2 text-[13px] text-muted">{left}</p>
                    <div
                        role="progressbar"
                        aria-label="Evaluation progress"
                        aria-valuemin={0}
                        aria-valuemax={evaluation.total_steps}
                        aria-valuenow={current - 1}
                        className="mt-3 h-1.5 overflow-hidden rounded-full bg-divider"
                    >
                        <div
                            className="h-full rounded-full bg-brand-dark transition-[width] duration-700"
                            style={{ width: `${((current - 0.35) / evaluation.total_steps) * 100}%` }}
                        />
                    </div>
                    <ol className="mt-5 space-y-5">
                        {STEPS.map((item, index) => {
                            const state = index + 1 < current ? 'done' : index + 1 === current ? 'active' : 'waiting';
                            return (
                                <li key={item.id} className="flex items-center gap-3">
                                    <span
                                        className={cn(
                                            'grid size-9 shrink-0 place-items-center rounded-full',
                                            state === 'done' && 'bg-success-soft text-success',
                                            state === 'active' && 'bg-accent-soft text-[#B84A0F]',
                                            state === 'waiting' && 'bg-canvas text-muted',
                                        )}
                                    >
                                        {state === 'done' && <Check aria-hidden="true" className="size-4" />}
                                        {state === 'active' && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                                        {state === 'waiting' && <Clock aria-hidden="true" className="size-4" />}
                                    </span>
                                    <span>
                                        <span className="block text-sm font-semibold text-ink">
                                            {item.label}
                                            <span className="sr-only">
                                                {state === 'done' ? ' (done)' : state === 'active' ? ' (in progress)' : ' (waiting)'}
                                            </span>
                                        </span>
                                        {item.detail && <span className="block text-[13px] text-muted">{item.detail}</span>}
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                </section>

                <div className="space-y-4">
                    <section className="rounded-card bg-brand-soft p-5">
                        <h2 className="text-lg tracking-[-0.01em] text-ink">You can leave this page</h2>
                        <p className="mt-2 text-[13px] text-muted">
                            We’ll notify you when the report is ready. If it fails, your recording stays saved and you can
                            retry.
                        </p>
                    </section>
                    <Button variant="neutral" className="w-full" to="/practice">
                        Back to Solo Practice
                    </Button>
                </div>
            </div>
        </>
    );
}
