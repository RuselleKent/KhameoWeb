// FRONTEND ONLY: no backend yet. The file bar on setup step 4 (Guided) once your slides or script are
// uploaded. "Change file" asks first, because a new file clears your sections and every change to them;
// then the step goes back to the upload screen.

import { useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import Pill from '../../../groups/components/Pill';

/** `file`: { name, kind, slides?, words? }. `onChange()` clears the file and its sections. */
export default function UploadedFile({ file, onChange }) {
    const [confirming, setConfirming] = useState(false);
    const isSlides = file.kind === 'slides';

    return (
        <div className="flex items-center gap-4 rounded-card border border-divider bg-white px-5 py-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark">
                <FileText aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
                <p className="text-xs text-muted">
                    {isSlides ? `${file.slides} slides` : `${file.words} words`} ·{' '}
                    {isSlides ? 'Visual outlines' : 'Memorized script'}
                </p>
            </div>
            <Pill tone="success">Uploaded</Pill>
            <button
                type="button"
                onClick={() => setConfirming(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold text-ink hover:bg-canvas"
            >
                <RefreshCw aria-hidden="true" className="size-4" />
                Change file
            </button>

            <ConfirmDialog
                open={confirming}
                title="Change your file?"
                confirmLabel="Change file"
                cancelLabel="Keep this file"
                onConfirm={() => {
                    setConfirming(false);
                    onChange();
                }}
                onCancel={() => setConfirming(false)}
            >
                “{file.name}” will be removed, along with its sections and every change you made to them, including
                the Removed tab. You’ll upload a new file next.
            </ConfirmDialog>
        </div>
    );
}