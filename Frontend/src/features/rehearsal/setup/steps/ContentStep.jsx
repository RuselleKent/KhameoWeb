// FRONTEND ONLY: no backend yet (uploadMaterial and writeQuestions in setup.api.js answer from sample data).
// Setup step 4 (/rehearsal/new/setup/content): upload your slides or script (Guided), or set a topic and
// questions (Practice question).

import { useState } from 'react';
import { Sparkles, Trash2, Upload } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import { uploadMaterial, writeQuestions } from '../setup.api';
import { selectedAudiences } from '../setupDraft';
import SectionList from './SectionList';

const MAX_BYTES = 25 * 1024 * 1024;
const EXTENSIONS = ['.pptx', '.pdf', '.docx'];

export default function ContentStep() {
    const { draft, change } = useOutletContext();
    const { content } = draft;

    function setContent(update) {
        change({ content: { ...content, ...update } });
    }

    if (draft.delivery.method === 'practice') {
        return <PracticeQuestions draft={draft} setContent={setContent} />;
    }

    return (
        <div className="grid grid-cols-[1fr_1.15fr] items-start gap-4">
            <div className="space-y-4">
                <UploadPanel goal={draft.delivery.goal} content={content} setContent={setContent} />
                <Panel title="What happens next">
                    <ol className="mt-2 list-decimal pl-5 text-sm text-ink">
                        <li>AI splits your material into sections by topic.</li>
                        <li>You reorder the sections if you are not happy.</li>
                        <li>
                            {draft.delivery.goal === 'script'
                                ? 'Only the section titles show while you rehearse from memory.'
                                : 'Your slides guide you while you rehearse, as if you were presenting.'}
                        </li>
                    </ol>
                </Panel>
            </div>
            {content.sections.length > 0 ? (
                <SectionList sections={content.sections} onChange={(sections) => setContent({ sections })} />
            ) : (
                <Panel title="Presentation Sections">
                    <p className="mt-3 text-sm text-muted">Your sections show here after you upload your material.</p>
                </Panel>
            )}
        </div>
    );
}

/** Drop area for the slides (visual outlines) or script (memorize). */
function UploadPanel({ goal, content, setContent }) {
    const [state, setState] = useState({ uploading: false, error: '' });
    const [dragging, setDragging] = useState(false);

    async function take(file) {
        if (!file) return;
        const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
        if (!EXTENSIONS.includes(extension)) {
            setState({ uploading: false, error: 'Use a PPTX, PDF or DOCX file.' });
            return;
        }
        if (file.size > MAX_BYTES) {
            setState({ uploading: false, error: 'Use a file under 25 MB.' });
            return;
        }

        setState({ uploading: true, error: '' });
        try {
            const result = await uploadMaterial(file);
            setContent({ file: result.file, sections: result.sections });
            setState({ uploading: false, error: '' });
        } catch (error) {
            const message = error.response?.data?.errors?.file?.[0] ?? 'Couldn’t upload the file. Try again.';
            setState({ uploading: false, error: message });
        }
    }

    return (
        <Panel
            title={goal === 'script' ? 'Upload your script' : 'Upload your presentation material'}
            subtitle="PPTX, PDF or DOCX, up to 50 slides and 25 MB."
        >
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
                    'mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center',
                    dragging ? 'border-brand bg-brand-soft' : 'border-line hover:bg-canvas',
                    state.uploading && 'pointer-events-none opacity-60',
                )}
            >
                <Upload aria-hidden="true" className="size-6 text-ink" />
                <span className="mt-2 text-sm font-semibold text-ink">
                    {state.uploading ? 'Uploading and splitting into sections…' : 'Drop your file here'}
                </span>
                <span className="text-xs text-muted">or choose one from your computer</span>
                <input
                    type="file"
                    accept={EXTENSIONS.join(',')}
                    className="sr-only"
                    disabled={state.uploading}
                    onChange={(event) => {
                        take(event.target.files?.[0]);
                        event.target.value = '';
                    }}
                />
            </label>

            {state.error && <FieldError className="mt-3">{state.error}</FieldError>}
            {content.file && !state.error && (
                <p className="mt-3 flex items-center justify-between gap-3 text-xs text-ink">
                    <span className="truncate">
                        {content.file.name} · {content.file.slides} slides
                    </span>
                    <Pill tone="success">Uploaded</Pill>
                </p>
            )}
        </Panel>
    );
}

/** A topic, AI-written questions, and your own questions (Practice question). */
function PracticeQuestions({ draft, setContent }) {
    const { content } = draft;
    const [text, setText] = useState('');
    const [writing, setWriting] = useState(false);
    const [writeFailed, setWriteFailed] = useState(false);

    function addQuestion(event) {
        event.preventDefault();
        if (!text.trim()) return;
        setContent({ questions: [...content.questions, { id: `own-${Date.now()}`, text: text.trim() }] });
        setText('');
    }

    async function generate() {
        setWriting(true);
        setWriteFailed(false);
        try {
            const audiences = selectedAudiences(draft).map((audience) => audience.name);
            const { questions } = await writeQuestions(content.topic, audiences);
            setContent({ questions: [...content.questions, ...questions] });
        } catch {
            setWriteFailed(true);
        } finally {
            setWriting(false);
        }
    }

    return (
        <Panel
            title="Practice questions"
            subtitle="You answer each question on the spot after a 3-second countdown."
            className="max-w-[760px]"
        >
            <label className="mt-4 block">
                <span className="text-sm font-semibold text-ink">Topic</span>
                <input
                    value={content.topic}
                    onChange={(event) => setContent({ topic: event.target.value })}
                    placeholder="e.g. My thesis methods and results"
                    className="mt-2 h-11 w-full rounded-xl border border-field bg-white px-4 text-sm text-ink outline-none focus:border-brand"
                />
            </label>
            <Button
                variant="neutral"
                size="sm"
                className="mt-3"
                disabled={!content.topic.trim()}
                loading={writing}
                loadingText="Writing questions…"
                onClick={generate}
            >
                <Sparkles aria-hidden="true" className="size-4" />
                Write questions with AI
            </Button>
            {writeFailed && <FieldError className="mt-2">Couldn’t write questions right now. Try again.</FieldError>}

            <p className="mt-5 text-sm font-semibold text-ink">Your questions</p>
            {content.questions.length === 0 ? (
                <p className="mt-1 text-xs text-muted">No questions yet.</p>
            ) : (
                <ol className="mt-2 space-y-2">
                    {content.questions.map((question, index) => (
                        <li
                            key={question.id}
                            className="flex items-center gap-3 rounded-xl bg-canvas px-4 py-2.5 text-sm text-ink"
                        >
                            <span className="font-semibold text-muted">{index + 1}</span>
                            <span className="flex-1">{question.text}</span>
                            <button
                                type="button"
                                aria-label={`Remove question ${index + 1}`}
                                onClick={() =>
                                    setContent({
                                        questions: content.questions.filter((item) => item.id !== question.id),
                                    })
                                }
                                className="grid size-7 place-items-center rounded-full text-muted hover:bg-white hover:text-danger"
                            >
                                <Trash2 aria-hidden="true" className="size-3.5" />
                            </button>
                        </li>
                    ))}
                </ol>
            )}

            <form onSubmit={addQuestion} className="mt-3 flex gap-2">
                <input
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Type a question"
                    aria-label="New question"
                    className="h-10 flex-1 rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand"
                />
                <Button type="submit" size="sm" className="h-10" disabled={!text.trim()}>
                    Add question
                </Button>
            </form>
        </Panel>
    );
}