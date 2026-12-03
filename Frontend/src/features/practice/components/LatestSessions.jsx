// FRONTEND ONLY: no backend yet (retryEvaluation / deleteSession in practice.api.js use sample data).
// "Latest sessions" on Solo Practice: your newest attempts, with retry, delete (after confirming) and links.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../../../components/ui/Alert';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { formatShortDay } from '../../home/dates';
import { deleteSession, retryEvaluation } from '../practice.api';
import SessionRow from './SessionRow';

/** `onChange(sessions)` gets the updated list after a retry or delete. */
export default function LatestSessions({ sessions, onChange }) {
    const [busyId, setBusyId] = useState(null);
    const [failed, setFailed] = useState(null); // 'retry' | 'delete' | null
    const [deleting, setDeleting] = useState(null); // session waiting for "Delete this session?"
    const [retryingAgain, setRetryingAgain] = useState(null); // failed session that was already retried

    async function retry(session) {
        setRetryingAgain(null);
        setBusyId(session.id);
        setFailed(null);
        try {
            const updated = await retryEvaluation(session.id);
            onChange(sessions.map((item) => (item.id === updated.id ? updated : item)));
        } catch {
            setFailed('retry');
        } finally {
            setBusyId(null);
        }
    }

    async function confirmDelete() {
        const session = deleting;
        setBusyId(session.id);
        setFailed(null);
        try {
            await deleteSession(session.id);
            onChange(sessions.filter((item) => item.id !== session.id));
        } catch {
            setFailed('delete');
        } finally {
            setBusyId(null);
            setDeleting(null);
        }
    }

    return (
        <section className="rounded-card border border-divider bg-white p-5">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-base leading-tight text-ink">Latest sessions</h2>
                {/* FRONTEND ONLY: the full history isn't built yet; this opens a placeholder page. */}
                <Link to="/practice/history" className="text-sm font-semibold text-ink underline underline-offset-2">
                    View all history
                </Link>
            </div>

            {failed && (
                <Alert variant="error" className="mt-3">
                    {failed === 'retry'
                        ? 'Couldn’t restart the evaluation. Try again.'
                        : 'Couldn’t delete that session. Try again.'}
                </Alert>
            )}

            {sessions.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-line px-6 py-10 text-center">
                    <p className="text-sm font-semibold text-ink">No practice sessions yet</p>
                    <p className="mt-1 text-sm text-muted">Record your first session and its score shows up here.</p>
                    <Button to="/practice/new/setup" size="sm" className="mt-4">
                        Start a session
                    </Button>
                </div>
            ) : (
                <ul className="mt-2">
                    {sessions.map((session) => (
                        <SessionRow
                            key={session.id}
                            session={session}
                            busy={busyId === session.id}
                            onRetry={() => (session.retry_count > 0 ? setRetryingAgain(session) : retry(session))}
                            onDelete={() => setDeleting(session)}
                        />
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={Boolean(deleting)}
                title="Delete this session?"
                confirmLabel="Delete session"
                loading={Boolean(deleting) && busyId === deleting.id}
                loadingText="Deleting…"
                onConfirm={confirmDelete}
                onCancel={() => setDeleting(null)}
            >
                “{deleting?.title}” from {deleting && formatShortDay(deleting.recorded_at)} will be removed with its
                recording, transcript and evaluation. This cannot be undone.
            </ConfirmDialog>

            {/* Shown when an attempt that was already retried failed again. */}
            <ConfirmDialog
                open={Boolean(retryingAgain)}
                title="Evaluation failed again"
                confirmLabel="Retry evaluation"
                cancelLabel="Not now"
                variant="primary"
                onConfirm={() => retry(retryingAgain)}
                onCancel={() => setRetryingAgain(null)}
            >
                We still could not score your attempt. Your recording is safe. You can try once more or come back later;
                failed attempts stay in your history.
            </ConfirmDialog>
        </section>
    );
}