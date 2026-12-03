// FRONTEND ONLY: no backend yet (uploadSlides / uploadScript in setup.api.js answer from sample data).
// The first part of setup step 4 (Guided), before anything is uploaded: the drop area for your slides
// (visual outlines) or your script (memorized), with what happens after you upload.
// Once a file is in, ContentStep shows UploadedFile and the section editor instead.

import { useState } from 'react';
import { Upload } from 'lucide-react';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import { uploadScript, uploadSlides } from '../setup.api';

const MAX_BYTES = 25 * 1024 * 1024;

const KINDS = {
    slides: {
        title: 'Upload your presentation material',
        hint: 'PPTX or PDF, up to 50 slides and 25 MB.',
        extensions: ['.pptx', '.pdf'],
        wrongType: 'Use a PPTX or PDF file.',
        upload: uploadSlides,
        working: 'Uploading and splitting into sections…',
        steps: [
            'AI splits your slides into sections by topic.',
            'Move, rename, split, merge or remove sections and slides until it matches how you’ll present.',
            'Your slides guide you while you rehearse, as if you were presenting.',
        ],
    },
    script: {
        title: 'Upload your script',
        hint: 'DOCX, PDF or TXT, up to 25 MB.',
        extensions: ['.docx', '.pdf', '.txt'],
        wrongType: 'Use a DOCX, PDF or TXT file.',
        upload: uploadScript,
        working: 'Reading your script and finding key points…',
        steps: [
            'AI splits your script into sections, keeping your exact words, and picks the key points of each.',
            'Edit any section’s script and key points. Move, rename, split, merge or remove sections.',
            'Only the section titles and key points show while you rehearse from memory.',
        ],
    },
};

/** `onUploaded(result)` gets what the upload request answered. */
export default function UploadPanel({ kind, onUploaded }) {
    const settings = KINDS[kind];
    const [state, setState] = useState({ uploading: false, error: '' });
    const [dragging, setDragging] = useState(false);

    async function take(chosen) {
        if (!chosen) return;
        const extension = chosen.name.slice(chosen.name.lastIndexOf('.')).toLowerCase();
        if (!settings.extensions.includes(extension)) {
            setState({ uploading: false, error: settings.wrongType });
            return;
        }
        if (chosen.size > MAX_BYTES) {
            setState({ uploading: false, error: 'Use a file under 25 MB.' });
            return;
        }

        setState({ uploading: true, error: '' });
        try {
            const result = await settings.upload(chosen);
            setState({ uploading: false, error: '' });
            onUploaded(result);
        } catch (error) {
            const message = error.response?.data?.errors?.file?.[0] ?? 'Couldn’t upload the file. Try again.';
            setState({ uploading: false, error: message });
        }
    }

    return (
        <Panel title={settings.title} subtitle={settings.hint}>
            <label
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    take(event.dataTransfer.files?.[0]);
                }}
                className={cn(
                    'mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-12 text-center',
                    dragging ? 'border-brand bg-brand-soft' : 'border-line hover:bg-canvas',
                    state.uploading && 'pointer-events-none opacity-60',
                )}
            >
                <Upload aria-hidden="true" className="size-7 text-ink" />
                <span className="mt-3 text-sm font-semibold text-ink">
                    {state.uploading ? settings.working : 'Drop your file here'}
                </span>
                <span className="text-xs text-muted">or choose one from your computer</span>
                <input
                    type="file"
                    accept={settings.extensions.join(',')}
                    className="sr-only"
                    disabled={state.uploading}
                    onChange={(event) => {
                        take(event.target.files?.[0]);
                        event.target.value = '';
                    }}
                />
            </label>

            {state.error && <FieldError className="mt-3">{state.error}</FieldError>}

            <h3 className="mt-6 text-sm font-semibold text-ink">What happens next</h3>
            <ol className="mt-3 grid grid-cols-3 gap-3">
                {settings.steps.map((text, index) => (
                    <li key={text} className="flex gap-3 rounded-xl bg-canvas px-4 py-3">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-dark text-xs font-semibold text-white">
                            {index + 1}
                        </span>
                        <span className="text-xs leading-relaxed text-ink">{text}</span>
                    </li>
                ))}
            </ol>
        </Panel>
    );
}