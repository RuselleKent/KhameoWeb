// Step 4 of "Create a group activity": the host's material (uploaded with uploadActivityMaterial()
// in activities.api.js and split into equal sections), or the topic and questions of a practice round.
// Splitting by topic with AI and writing questions with AI come with the Brain service.

import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import Button from '../../../../../components/ui/Button';
import FieldError from '../../../../../components/ui/FieldError';
import { getFieldErrors } from '../../../../../lib/apiErrors';
import { cn } from '../../../../../lib/utils';
import OptionCard from '../../../components/OptionCard';
import Panel from '../../../components/Panel';
import Pill from '../../../components/Pill';
import { uploadActivityMaterial } from '../../../activities.api';
import { splitIntoSections } from '../activitySetup';

/** Material for Guided activities, or a topic and questions for Practice question. */
export default function ContentStep({ activity, change, groupId }) {
    const { content, delivery } = activity;

    function setContent(update) {
        change({ content: { ...content, ...update } });
    }

    if (delivery.method === 'practice') {
        return <PracticeQuestions content={content} setContent={setContent} />;
    }

    return (
        <div className="flex flex-col gap-4">
            <Panel title="Who provides the material?">
                <div role="radiogroup" className="mt-3 grid grid-cols-2 gap-3">
                    <OptionCard
                        selected={content.provider === 'host'}
                        onSelect={() => setContent({ provider: 'host' })}
                        title="Everyone uses yours"
                        description="Upload one deck below. Every member presents the same material."
                    />
                    <OptionCard
                        selected={content.provider === 'members'}
                        onSelect={() => setContent({ provider: 'members' })}
                        title="Members upload their own"
                        description="Each member adds their own slides or script when they start."
                    />
                </div>
            </Panel>

            {content.provider === 'host' ? (
                <div className="grid grid-cols-[1fr_1.2fr] items-start gap-4">
                    <div className="flex flex-col gap-4">
                        <UploadPanel groupId={groupId} timeLimit={activity.timeLimit} content={content} setContent={setContent} />
                        <Panel title="What happens next">
                            <ol className="mt-2 list-decimal pl-5 text-sm text-ink">
                                <li>Your slides are split into equal sections.</li>
                                <li>Rename, reorder or remove sections until they match your talk.</li>
                                <li>Your slides guide you while you rehearse, as if you were presenting.</li>
                            </ol>
                        </Panel>
                    </div>
                    <SectionsPanel content={content} setContent={setContent} />
                </div>
            ) : (
                <Panel>
                    <p className="text-sm text-ink">
                        Members add their own slides or script when they start. AI splits each upload into sections for
                        them.
                    </p>
                </Panel>
            )}
        </div>
    );
}

/** Drop area for the deck (PPTX or PDF). Uploads right away and splits the slides into sections. */
function UploadPanel({ groupId, timeLimit, content, setContent }) {
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    async function pickFile(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        setUploading(true);
        setError('');
        try {
            const material = await uploadActivityMaterial(groupId, file);
            setContent({ file: material, sections: splitIntoSections(material.slides, timeLimit) });
        } catch (uploadError) {
            setError(getFieldErrors(uploadError).file ?? 'Couldn’t upload the file. Try again.');
        } finally {
            setUploading(false);
        }
    }

    return (
        <Panel title="Upload the activity material" subtitle="PPTX or PDF, up to 50 MB.">
            <label className="mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line px-4 py-8 text-center hover:bg-canvas">
                <Upload aria-hidden="true" className="size-6 text-ink" />
                <span className="mt-2 text-sm font-semibold text-ink">Drop your file here</span>
                <span className="text-xs text-muted">or choose one from your computer</span>
                <input type="file" accept=".pptx,.pdf" onChange={pickFile} disabled={uploading} className="sr-only" />
            </label>

            {uploading && <p className="mt-3 text-xs text-muted">Uploading…</p>}
            {error && <FieldError className="mt-3">{error}</FieldError>}

            {content.file && !uploading && (
                <p className="mt-3 flex items-center justify-between gap-3 text-xs text-ink">
                    <span className="truncate">
                        {content.file.name}
                        {content.file.slides && ` · ${content.file.slides} slides`}
                    </span>
                    <Pill tone="success">Uploaded</Pill>
                </p>
            )}
        </Panel>
    );
}

/** The sections AI made from the deck. Scrolls inside the panel; sections can be moved or removed. */
function SectionsPanel({ content, setContent }) {
    const { sections } = content;
    const totalMinutes = sections.reduce((total, section) => total + section.minutes, 0);

    function move(index, direction) {
        const next = [...sections];
        const [section] = next.splice(index, 1);
        next.splice(index + direction, 0, section);
        setContent({ sections: next });
    }

    function remove(id) {
        setContent({ sections: sections.filter((section) => section.id !== id) });
    }

    function add() {
        const last = sections.at(-1);
        const from = last ? last.to + 1 : 1;
        setContent({
            sections: [...sections, { id: Date.now(), title: 'New section', from, to: from, minutes: 1 }],
        });
    }

    return (
        <Panel
            title="Presentation Sections"
            action={
                <Pill tone="success">
                    {sections.length} sections · {totalMinutes}:00 min
                </Pill>
            }
        >
            <ol className="mt-4 flex max-h-[520px] flex-col gap-3 overflow-y-auto pr-1">
                {sections.map((section, index) => (
                    <li key={section.id} className="rounded-xl border border-divider p-3">
                        <div className="flex items-start gap-3">
                            <span className="text-sm font-semibold text-muted">{index + 1}</span>
                            <div className="min-w-0 flex-1">
                                <input
                                    value={section.title}
                                    onChange={(event) =>
                                        setContent({
                                            sections: sections.map((item) =>
                                                item.id === section.id ? { ...item, title: event.target.value } : item,
                                            ),
                                        })
                                    }
                                    aria-label={`Section ${index + 1} title`}
                                    className="w-full bg-transparent text-sm font-semibold text-ink outline-none"
                                />
                                <p className="text-xs text-muted">
                                    {section.from === section.to
                                        ? `Slide ${section.from}`
                                        : `Slides ${section.from} to ${section.to}`}
                                </p>
                            </div>
                            <span className="text-sm text-ink tabular-nums">{section.minutes}:00 min</span>
                            <div className="flex gap-1">
                                <IconButton label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                                    <ArrowUp className="size-3.5" />
                                </IconButton>
                                <IconButton
                                    label="Move down"
                                    disabled={index === sections.length - 1}
                                    onClick={() => move(index, 1)}
                                >
                                    <ArrowDown className="size-3.5" />
                                </IconButton>
                                <IconButton label="Remove section" onClick={() => remove(section.id)}>
                                    <Trash2 className="size-3.5" />
                                </IconButton>
                            </div>
                        </div>

                        {/* FRONTEND ONLY: plain numbered tiles until the backend sends slide images. */}
                        <div className="mt-3 flex flex-wrap gap-2">
                            {Array.from({ length: section.to - section.from + 1 }, (_, offset) => (
                                <span
                                    key={offset}
                                    className="grid h-16 w-28 place-items-center rounded-lg bg-brand-soft text-xs font-semibold text-brand"
                                >
                                    Slide {section.from + offset}
                                </span>
                            ))}
                        </div>
                    </li>
                ))}
            </ol>

            <button
                type="button"
                onClick={add}
                className="mt-3 flex h-10 w-full items-center justify-center gap-1 rounded-full border border-line text-sm font-semibold text-ink hover:bg-canvas"
            >
                <Plus aria-hidden="true" className="size-4" />
                Add section
            </button>
        </Panel>
    );
}

/** Topic plus the questions members will answer (Practice question activities). */
function PracticeQuestions({ content, setContent }) {
    const [draft, setDraft] = useState('');

    function addQuestion() {
        setContent({ questions: [...content.questions, { id: Date.now(), text: draft.trim() }] });
        setDraft('');
    }

    return (
        <Panel title="Practice questions" subtitle="Members answer each question on the spot after a 3-second countdown.">
            <label className="mt-4 block">
                <span className="text-sm font-semibold text-ink">Topic</span>
                <input
                    value={content.topic}
                    onChange={(event) => setContent({ topic: event.target.value })}
                    placeholder="e.g. Thesis defense questions about your methods"
                    className="mt-2 w-full rounded-xl border border-divider px-4 py-3 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                />
            </label>

            {/* FRONTEND ONLY: AI question writing isn't connected yet. */}
            <Button variant="neutral" size="sm" className="mt-3" disabled>
                <Sparkles aria-hidden="true" className="size-4" />
                Write questions with AI (coming soon)
            </Button>

            <p className="mt-5 text-sm font-semibold text-ink">Your questions</p>
            <ol className="mt-2 flex flex-col gap-2">
                {content.questions.map((question, index) => (
                    <li key={question.id} className="flex items-center gap-3 rounded-xl bg-canvas px-4 py-2.5 text-sm text-ink">
                        <span className="font-semibold text-muted">{index + 1}</span>
                        <span className="flex-1">{question.text}</span>
                        <IconButton
                            label="Remove question"
                            onClick={() =>
                                setContent({ questions: content.questions.filter((item) => item.id !== question.id) })
                            }
                        >
                            <Trash2 className="size-3.5" />
                        </IconButton>
                    </li>
                ))}
            </ol>

            <div className="mt-3 flex gap-2">
                <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Type a question"
                    aria-label="New question"
                    className="h-10 flex-1 rounded-xl border border-divider px-3 text-sm text-ink outline-none placeholder:text-ink/40 focus:border-brand"
                />
                <Button size="sm" className="h-10" disabled={!draft.trim()} onClick={addQuestion}>
                    Add question
                </Button>
            </div>
        </Panel>
    );
}

/** Small round icon button. */
function IconButton({ label, onClick, disabled, children }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'grid size-7 place-items-center rounded-full border border-line text-ink hover:bg-canvas',
                'disabled:opacity-30',
            )}
        >
            {children}
        </button>
    );
}