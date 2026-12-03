// FRONTEND ONLY: no backend yet (the draft comes from getPracticeHome in practice.api.js).
// "Continue your setup": a setup you left before recording. Resume it, or discard it after confirming.

import { useState } from 'react';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { formatAgo } from '../practiceText';
import PillButton from './PillButton';

/** `onDiscard()` removes the draft and resolves when it's gone. */
export default function SetupDraftCard({ draft, onDiscard }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function discard() {
        setBusy(true);
        setFailed(false);
        try {
            await onDiscard();
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
            setConfirming(false);
        }
    }

    return (
        <section className="flex items-center justify-between gap-4 rounded-card border border-divider border-l-4 border-l-brand bg-white px-5 py-4">
            <div>
                <h2 className="text-base leading-tight text-ink">Continue your setup</h2>
                <p className="mt-1 text-xs text-muted">
                    {draft.title} · saved {formatAgo(draft.saved_at)}
                </p>
                {failed && <p className="mt-1 text-xs text-danger">Couldn’t discard the setup. Try again.</p>}
            </div>
            <div className="flex gap-2">
                {/* FRONTEND ONLY: the setup isn't built yet; this opens a placeholder page. */}
                <PillButton to={`/practice/new/setup?draft=${draft.id}`} size="md">
                    Resume
                </PillButton>
                <PillButton tone="danger" size="md" onClick={() => setConfirming(true)}>
                    Discard
                </PillButton>
            </div>

            <ConfirmDialog
                open={confirming}
                title="Discard this setup?"
                confirmLabel="Discard setup"
                cancelLabel="Keep setup"
                loading={busy}
                loadingText="Discarding…"
                onConfirm={discard}
                onCancel={() => setConfirming(false)}
            >
                “{draft.title}” and its saved settings will be removed. This cannot be undone.
            </ConfirmDialog>
        </section>
    );
}