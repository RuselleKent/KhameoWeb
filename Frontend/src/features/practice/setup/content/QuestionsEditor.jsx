// FRONTEND ONLY: no backend yet (generateQuestions in setup.api.js asks your local Brain, see QUESTIONS_FROM).
// Setup step 4 for Practice question: what you'll be asked about, AI-written questions and your own.
// - The AI writes from your topic and description, a few at a time, each with a hint. A setup can get 10 AI
//   questions in all: generating 1 leaves 9, and so on. New ones are added to the list; nothing is replaced.
// - Your own questions have no limit.
// - If the AI is down, it says so and nothing is used up; you can keep adding your own questions.
// Drag the handle (or ↑ ↓ on it) to reorder; edit or delete any question.

import { useEffect, useRef, useState } from 'react';
import { GripVertical, Minus, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import FieldError from '../../../../components/ui/FieldError';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import Pill from '../../../groups/components/Pill';
import { generateQuestions } from '../setup.api';
import { AI_QUESTIONS, selectedAudiences } from '../setupDraft';

const fieldClass =
    'w-full rounded-xl border border-field bg-white px-4 text-sm text-ink outline-none focus:border-brand';
const iconButton = 'grid size-8 place-items-center rounded-lg text-muted hover:bg-canvas disabled:opacity-30';

export default function QuestionsEditor({ draft, setContent }) {
    const { content } = draft;
    const { questions } = content;
    // Drafts saved before the 10-question allowance have no aiQuestionsLeft yet.
    const left = content.aiQuestionsLeft ?? AI_QUESTIONS;
    const [count, setCount] = useState(3);
    const [generating, setGenerating] = useState(false);
    const controller = useRef(null);
    const [generateError, setGenerateError] = useState('');
    const [text, setText] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [dragId, setDragId] = useState(null);

    const wanted = Math.max(1, Math.min(count, left));

    // Leaving the step stops a request that's still running.
    useEffect(() => () => controller.current?.abort(), []);

    function setQuestions(list) {
        setContent({ questions: list });
    }

    async function generate() {
        const current = new AbortController();
        controller.current = current;
        setGenerating(true);
        setGenerateError('');
        try {
            const result = await generateQuestions(
                {
                    topic: content.topic.trim(),
                    description: content.description.trim(),
                    audiences: selectedAudiences(draft).map((audience) => audience.name),
                    count: wanted,
                    // So the AI doesn't repeat what's already on the list.
                    avoid: questions.map((question) => question.text.trim()).filter(Boolean),
                    left,
                },
                { signal: current.signal },
            );
            setContent({ questions: [...questions, ...result.questions], aiQuestionsLeft: result.questions_left });
        } catch (error) {
            if (current.signal.aborted) return;
            setGenerateError(generateProblem(error));
            if (error.response?.status === 429) setContent({ aiQuestionsLeft: 0 });
        } finally {
            if (controller.current === current) controller.current = null;
            setGenerating(false);
        }
    }

    function addOwn(event) {
        event.preventDefault();
        if (!text.trim()) return;
        setQuestions([...questions, { id: `own-${Date.now()}`, text: text.trim(), ai: false, hint: '' }]);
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

    const canGenerate = content.topic.trim() && left > 0;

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
                        maxLength={3000}
                        className={cn(fieldClass, 'mt-2 resize-none py-3')}
                    />
                </label>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                    <span className="text-xs text-ink">How many questions to generate?</span>
                    <div className="flex items-center gap-1" role="group" aria-label="Questions to generate">
                        <button
                            type="button"
                            aria-label="Fewer questions"
                            disabled={wanted <= 1 || left === 0}
                            onClick={() => setCount(wanted - 1)}
                            className={cn(iconButton, 'rounded-full border border-line')}
                        >
                            <Minus aria-hidden="true" className="size-3.5" />
                        </button>
                        <span className="w-8 text-center text-base text-ink tabular-nums">
                            {left === 0 ? 0 : wanted}
                        </span>
                        <button
                            type="button"
                            aria-label="More questions"
                            disabled={wanted >= left}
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
                        Generate with AI
                    </Button>
                </div>
                <p className="mt-1 text-right text-[11px] text-muted">
                    {left === 0
                        ? `You’ve used all ${AI_QUESTIONS} AI questions for this setup. Add your own below.`
                        : `${left} of ${AI_QUESTIONS} AI questions left · new ones are added to your list`}
                </p>
                {!content.topic.trim() && left > 0 && (
                    <p className="mt-1 text-right text-[11px] text-muted">Add a topic to generate questions.</p>
                )}
                {generateError && <FieldError className="mt-2">{generateError}</FieldError>}
            </Panel>

            <form onSubmit={addOwn} className="flex gap-2">
                <input
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Type your own question and press Enter"
                    aria-label="Your own question"
                    maxLength={300}
                    className={cn(fieldClass, 'h-11')}
                />
                <Button type="submit" size="sm" className="h-11" disabled={!text.trim()}>
                    Add question
                </Button>
            </form>

            <Panel
                title="Questions list"
                action={
                    <Pill tone={questions.length ? 'success' : 'neutral'}>
                        {questions.length} {questions.length === 1 ? 'question' : 'questions'}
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
                                    <div className="flex-1">
                                        <p className={cn('text-sm', question.text.trim() ? 'text-ink' : 'text-danger')}>
                                            {question.text.trim() || 'Empty question: write it or delete it'}
                                        </p>
                                        {question.hint && (
                                            // Shown under the question during the practice too.
                                            <p className="mt-0.5 text-xs text-muted">Hint: {question.hint}</p>
                                        )}
                                    </div>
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

/** What to tell the person when the AI couldn't write questions. */
function generateProblem(error) {
    const status = error.response?.status;
    if (status === 429) return `You’ve used all ${AI_QUESTIONS} AI questions for this setup. Add your own instead.`;
    if (status === 422) return error.response.data?.message ?? 'Check the topic and description, then try again.';
    if (!error.response) {
        return 'We can’t reach the AI right now. You can add your own questions, or try again in a moment.';
    }
    return 'The AI couldn’t write questions right now. You can add your own, or try again in a moment.';
}