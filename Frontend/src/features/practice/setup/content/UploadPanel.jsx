// FRONTEND ONLY: no backend yet (uploadSlides / uploadScript in setup.api.js go to your local Brain or answer
// from sample data, see UPLOADS_FROM). The first part of setup step 4 (Guided), before anything is uploaded:
// the drop area for your slides (visual outlines) or your script (memorized), with what happens next.
// - The upload can be cancelled, and says so when a big file takes a while.
// - If the AI is down, the upload still works: the sections are split by rules and you adjust them by hand.
// - If the service that reads files can't be reached, it says so; a script can then be typed or pasted instead.
// Once a file is in, ContentStep shows UploadedFile and the section editor instead.

import { useEffect, useRef, useState } from 'react';
import { Keyboard, Upload } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import { uploadScript, uploadSlides } from '../setup.api';
import { scriptFromText } from './manualScript';
import { countWords } from './sectionEdits';

const MAX_BYTES = 25 * 1024 * 1024;
const SLOW_AFTER_MS = 15_000; // then the drop area says big files take a while
const MIN_TYPED_WORDS = 20;

const KINDS = {
    slides: {
        title: 'Upload your presentation material',
        hint: 'PPTX or PDF, up to 50 slides and 25 MB. A PDF shows your slides exactly as you designed them.',
        extensions: ['.pptx', '.pdf'],
        wrongType: 'Use a PPTX or PDF file.',
        upload: uploadSlides,
        working: 'Reading your slides and splitting them into sections…',
        unreachable: 'We can’t reach the service that reads your slides right now. Try again in a moment.',
        steps: [
            'AI splits your slides into sections by topic.',
            'Move, rename, split, merge or remove sections and slides until it matches how you’ll present.',
            'Your slides guide you while you rehearse, as if you were presenting.',
        ],
    },
    script: {
        title: 'Upload your script',
        hint: 'DOCX, PDF, TXT or MD, up to 25 MB.',
        extensions: ['.docx', '.pdf', '.txt', '.md'],
        wrongType: 'Use a DOCX, PDF, TXT or MD file.',
        upload: uploadScript,
        working: 'Reading your script and finding key points…',
        unreachable:
            'We can’t reach the service that reads your file right now. Try again in a moment, or type your script instead.',
        steps: [
            'AI splits your script into sections, keeping your exact words, and picks the key points of each.',
            'Edit any section’s script and key points. Move, rename, split, merge or remove sections.',
            'Only the section titles and key points show while you rehearse from memory.',
        ],
    },
};

/** `onUploaded(result)` gets what the upload answered: { file, slides?, sections, ai, warnings }. */
export default function UploadPanel({ kind, onUploaded }) {
    const settings = KINDS[kind];
    const [state, setState] = useState({ uploading: false, slow: false, error: '' });
    const [dragging, setDragging] = useState(false);
    const [typing, setTyping] = useState(false);
    const controller = useRef(null);

    // Leaving the step cancels an upload that's still running.
    useEffect(() => () => controller.current?.abort(), []);

    useEffect(() => {
        if (!state.uploading) return undefined;
        const timer = setTimeout(() => setState((current) => ({ ...current, slow: true })), SLOW_AFTER_MS);
        return () => clearTimeout(timer);
    }, [state.uploading]);

    async function take(chosen) {
        if (!chosen || state.uploading) return;
        const extension = chosen.name.slice(chosen.name.lastIndexOf('.')).toLowerCase();
        if (!settings.extensions.includes(extension)) {
            setState({ uploading: false, slow: false, error: settings.wrongType });
            return;
        }
        if (chosen.size > MAX_BYTES) {
            setState({ uploading: false, slow: false, error: 'Use a file under 25 MB.' });
            return;
        }

        const current = new AbortController();
        controller.current = current;
        setState({ uploading: true, slow: false, error: '' });
        try {
            const result = await settings.upload(chosen, { signal: current.signal });
            setState({ uploading: false, slow: false, error: '' });
            onUploaded(result);
        } catch (error) {
            if (current.signal.aborted) {
                setState({ uploading: false, slow: false, error: '' });
                return;
            }
            setState({ uploading: false, slow: false, error: uploadError(error, settings) });
        } finally {
            if (controller.current === current) controller.current = null;
        }
    }

    if (typing) {
        return <TypeScript onCancel={() => setTyping(false)} onDone={(text) => onUploaded(scriptFromText(text))} />;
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
                    'mt-4 flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-12 text-center',
                    dragging ? 'border-brand bg-brand-soft' : 'border-line',
                    state.uploading ? 'cursor-default' : 'cursor-pointer hover:bg-canvas',
                )}
            >
                <Upload aria-hidden="true" className={cn('size-7 text-ink', state.uploading && 'animate-pulse')} />
                <span role="status" className="mt-3 text-sm font-semibold text-ink">
                    {state.uploading ? settings.working : 'Drop your file here'}
                </span>
                <span className="text-xs text-muted">
                    {state.uploading
                        ? state.slow
                            ? 'Still working. Big files can take up to a minute.'
                            : 'This usually takes a few seconds.'
                        : 'or choose one from your computer'}
                </span>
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
                {state.uploading && (
                    <Button
                        variant="secondary"
                        size="sm"
                        className="mt-4"
                        onClick={(event) => {
                            event.preventDefault();
                            controller.current?.abort();
                        }}
                    >
                        Cancel
                    </Button>
                )}
            </label>

            {state.error && <FieldError className="mt-3">{state.error}</FieldError>}

            {kind === 'script' && !state.uploading && (
                <button
                    type="button"
                    onClick={() => setTyping(true)}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand underline underline-offset-2"
                >
                    <Keyboard aria-hidden="true" className="size-4" />
                    No file? Type or paste your script
                </button>
            )}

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

/** Typing or pasting the script instead of uploading a file. It's split into parts in the browser. */
function TypeScript({ onCancel, onDone }) {
    const [text, setText] = useState('');
    const words = countWords(text);
    const enough = words >= MIN_TYPED_WORDS;

    return (
        <Panel
            title="Type or paste your script"
            subtitle="Leave a blank line between paragraphs. A short line on its own, like “Introduction”, starts a new section."
        >
            <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={14}
                aria-label="Your script"
                placeholder="Good morning po, panel. Today we present…"
                className="mt-4 w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-sm leading-relaxed text-ink outline-none focus:border-brand"
            />
            <div className="mt-3 flex items-center gap-3">
                <span className="flex-1 text-xs text-muted">
                    {words} {words === 1 ? 'word' : 'words'}
                    {!enough && words > 0 && ` · at least ${MIN_TYPED_WORDS} to continue`}
                </span>
                <Button variant="secondary" size="sm" onClick={onCancel}>
                    Upload a file instead
                </Button>
                <Button size="sm" disabled={!enough} onClick={() => onDone(text)}>
                    Use this script
                </Button>
            </div>
        </Panel>
    );
}

/** What to tell the person when an upload fails. */
function uploadError(error, settings) {
    const message = error.response?.data?.errors?.file?.[0] ?? error.response?.data?.message;
    if (message) return message;
    if (!error.response) return settings.unreachable; // no answer at all: the service is down or offline
    return 'Couldn’t upload the file. Try again.';
}