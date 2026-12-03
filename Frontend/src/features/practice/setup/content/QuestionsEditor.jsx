// FRONTEND ONLY: no backend yet (generateQuestions in setup.api.js answers from sample data).
// Setup step 4 for Practice question: what you'll be asked about, AI-written questions (3 tries per setup)
// and your own, up to 10. Drag the handle (or ↑ ↓ on it) to reorder; edit or delete any question.

import { useState } from 'react';
import { GripVertical, Minus, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import { generateQuestions } from '../setup.api';
import { MAX_QUESTIONS, selectedAudiences } from '../setupDraft';

const fieldClass =
    'w-full rounded-xl border border-field bg-white px-4 text-sm text-ink outline-none focus:border-brand';
const iconButton = 'grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas disabled:opacity-30';

export default function QuestionsEditor({ draft, setContent }) {
    const { content } = draft;
    const { questions } = content;
    const ownCount = questions.filter((question) => !question.ai).length;
    const aiCount = questions.length - ownCount;
    // New AI questions replace the old ones, so only your own questions take up room.
    const room = MAX_QUESTIONS - ownCount;
    const [count, setCount] = useState(() => Math.max(1, Math.min(3, room)));
    const [generating, setGenerating] = useState(false);
    const [generateError, setGenerateError] = useState('');
    const [text, setText] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [dragId, setDragId] = useState(null);

    const wanted = Math.min(count, room);
    const full = questions.length >= MAX_QUESTIONS;

    function setQuestions(list) {
        setContent({ questions: list });
    }

    async function generate() {
        setGenerating(true);
        setGenerateError('');
        try {
            const result = await generateQuestions({
                topic: content.topic.trim(),
                description: content.description.trim(),
                count: wanted,
                audiences: selectedAudiences(draft).map((audience) => audience.name),
            });
            setContent({
                questions: [...questions.filter((question) => !question.ai), ...result.questions],
                aiTriesLeft: result.tries_left,
            });
        } catch (error) {
            if (error.response?.status === 429) {
                setContent({ aiTriesLeft: 0 });
                setGenerateError('You’ve used all 3 AI tries for this setup. Add your own questions instead.');
            } else {
                setGenerateError('Couldn’t write questions right now. Try again.');
            }
        } finally {
            setGenerating(false);
        }
    }

    function addOwn(event) {
        event.preventDefault();
        if (!text.trim() || full) return;
        setQuestions([...questions, { id: `own-${Date.now()}`, text: text.trim(), ai: false }]);
        setText('');
    }

    function move(id, toIndex) {
        if (toIndex < 0 || toIndex >= questions.length) return;
        const list = questions.filter((question) => question.id !== id);
        list.splice(
            toIndex,
            0,
            questions.find((question) => question.id === id),
        );
        setQuestions(list);
    }

    const canGenerate = content.topic.trim() && content.aiTriesLeft > 0 && room > 0;

    return (
        <div className="space-y-4">
            <Panel title="What will you be asked about?">
                <label className="mt-4 block">
                    <span className="text-sm font-semibold text-ink">Topic</span>
                    <input
                        value={content.topic}
                        onChange={(event) => setContent({ topic: event.target.value })}
                        placeholder="e.g. Questions on my thesis"
                        maxLength={120}
                        className={cn(fieldClass, 'mt-2 h-11')}
                    />
                </label>
                <label className="mt-4 block">
                    <span className="text-sm font-semibold text-ink">Description (optional)</span>
                    <textarea
                        value={content.description}
                        onChange={(event) => setContent({ description: event.target.value })}
                        placeholder="Paste your abstract or key points so the questions fit"
                        rows={3}
                        maxLength={1500}
                        className={cn(fieldClass, 'mt-2 resize-none py-3')}
                    />
                </label>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                    <span className="text-xs text-ink">How many questions to generate?</span>
                    <div className="flex items-center gap-1" role="group" aria-label="Questions to generate">
                        <button
                            type="button"
                            aria-label="Fewer questions"
                            disabled={wanted <= 1}
                            onClick={() => setCount(wanted - 1)}
                            className={cn(iconButton, 'rounded-full border border-line')}
                        >
                            <Minus aria-hidden="true" className="size-3.5" />
                        </button>
                        <span className="w-8 text-center text-base text-ink tabular-nums">{wanted}</span>
                        <button
                            type="button"
                            aria-label="More questions"
                            disabled={wanted >= room}
                            onClick={() => setCount(wanted + 1)}
                            className={cn(iconButton, 'rounded-full border border-line')}
                        >
                            <Plus aria-hidden="true" className="size-3.5" />
                        </button>
                    </div>
                    <Button
                        size="sm"
                        disabled={!canGenerate}
                        loading={generating}
                        loadingText="Writing questions…"
                        onClick={generate}
                    >
                        <Sparkles aria-hidden="true" className="size-4" />
                        {aiCount > 0 ? 'Regenerate with AI' : 'Generate with AI'}
                    </Button>
                </div>
                <p className="mt-1 text-right text-[11px] text-muted">
                    Up to {MAX_QUESTIONS} questions · {content.aiTriesLeft} of 3 AI tries left
                    {aiCount > 0 && ' · regenerating replaces the AI questions, not yours'}
                </p>
                {!content.topic.trim() && (
                    <p className="mt-1 text-right text-[11px] text-muted">Add a topic to generate questions.</p>
                )}
                {generateError && <FieldError className="mt-2">{generateError}</FieldError>}
            </Panel>

            <form onSubmit={addOwn} className="flex gap-2">
                <input
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    disabled={full}
                    placeholder={
                        full
                            ? `You have ${MAX_QUESTIONS} questions, the most allowed`
                            : 'Type your own question and press Enter'
                    }
                    aria-label="Your own question"
                    maxLength={300}
                    className={cn(fieldClass, 'h-11 disabled:opacity-60')}
                />
                <Button type="submit" size="sm" className="h-11" disabled={!text.trim() || full}>
                    Add question
                </Button>
            </form>

            <Panel
                title="Questions list"
                action={
                    <Pill tone={questions.length ? 'success' : 'neutral'}>
                        {questions.length} of {MAX_QUESTIONS}
                    </Pill>
                }
            >
                {questions.length === 0 ? (
                    <p className="mt-3 text-sm text-muted">No questions yet. Generate some with AI or add your own.</p>
                ) : (
                    <ol className="mt-3 space-y-2">
                        {questions.map((question, index) => (
                            <li
                                key={question.id}
                                onDragOver={(event) => dragId && event.preventDefault()}
                                onDrop={() => {
                                    if (dragId) move(dragId, index);
                                    setDragId(null);
                                }}
                                className={cn(
                                    'flex items-center gap-2 rounded-xl border border-divider bg-white px-3 py-2',
                                    dragId === question.id && 'opacity-50',
                                )}
                            >
                                <button
                                    type="button"
                                    draggable
                                    onDragStart={() => setDragId(question.id)}
                                    onDragEnd={() => setDragId(null)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                                            event.preventDefault();
                                            move(question.id, index + (event.key === 'ArrowUp' ? -1 : 1));
                                        }
                                    }}
                                    aria-label={`Move question ${index + 1} (drag, or use the arrow keys)`}
                                    className="cursor-grab text-muted hover:text-ink"
                                >
                                    <GripVertical aria-hidden="true" className="size-4" />
                                </button>
                                <span className="w-5 text-sm font-semibold text-ink">{index + 1}</span>
                                {question.ai ? (
                                    <Sparkles aria-label="Written by AI" className="size-4 shrink-0 text-brand" />
                                ) : (
                                    <span className="size-4 shrink-0" />
                                )}
                                {editingId === question.id ? (
                                    <input
                                        autoFocus
                                        value={question.text}
                                        maxLength={300}
                                        onChange={(event) =>
                                            setQuestions(
                                                questions.map((item) =>
                                                    item.id === question.id
                                                        ? { ...item, text: event.target.value }
                                                        : item,
                                                ),
                                            )
                                        }
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === 'Escape') setEditingId(null);
                                        }}
                                        onBlur={() => setEditingId(null)}
                                        aria-label={`Question ${index + 1}`}
                                        className="h-9 flex-1 rounded-lg border border-brand bg-white px-3 text-sm text-ink outline-none"
                                    />
                                ) : (
                                    <p
                                        className={cn(
                                            'flex-1 text-sm',
                                            question.text.trim() ? 'text-ink' : 'text-danger',
                                        )}
                                    >
                                        {question.text.trim() || 'Empty question: write it or delete it'}
                                    </p>
                                )}
                                <button
                                    type="button"
                                    aria-label={`Edit question ${index + 1}`}
                                    onClick={() => setEditingId(question.id)}
                                    className={iconButton}
                                >
                                    <Pencil aria-hidden="true" className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    aria-label={`Delete question ${index + 1}`}
                                    onClick={() => setQuestions(questions.filter((item) => item.id !== question.id))}
                                    className={cn(iconButton, 'text-danger')}
                                >
                                    <Trash2 aria-hidden="true" className="size-4" />
                                </button>
                            </li>
                        ))}
                    </ol>
                )}
            </Panel>
        </div>
    );
}   