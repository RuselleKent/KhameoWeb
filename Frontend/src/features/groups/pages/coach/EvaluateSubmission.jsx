// Grading one submission (/groups/:groupId/review/:submissionId) in a private group, for its Coach, a Co-Host
// who may grade, or the Primary Host. From getSubmission() and saveGrade() in grading.api.js
// (docs/api-grading.md sections 2–3). The AI draft, transcript and delivery numbers come from the Brain;
// the recording itself streams from the Brain too, so here the player only places timestamp notes.

import { useCallback, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { formatEventTime } from '../../../../lib/formatDate';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { formatSeconds, initials } from '../../components/timeAgo';
import { getSubmission, saveGrade } from '../../grading.api';

export default function EvaluateSubmission() {
    const { groupId, submissionId } = useParams();
    const load = useCallback(() => getSubmission(groupId, submissionId), [groupId, submissionId]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <section>
            <title>Evaluate · Khameo</title>
            <PageState loading={loading} error={error} onRetry={reload} label="this submission" className="h-[520px]">
                {/* `key` resets the screen when Previous / Next opens another submission. */}
                {data && <EvaluateView key={data.id} submission={data} groupId={groupId} />}
            </PageState>
        </section>
    );
}

/** The grading screen: recording, telemetry, transcript, notes and feedback on the left; scores on the right. */
function EvaluateView({ submission: initial, groupId }) {
    const navigate = useNavigate();
    const [submission, setSubmission] = useState(initial);
    const [scores, setScores] = useState(() =>
        Object.fromEntries(initial.criteria.map((item) => [item.id, item.yours ?? item.ai ?? ''])),
    );
    const [notes, setNotes] = useState(() => initial.notes.map((note, index) => ({ ...note, id: index + 1 })));
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [feedback, setFeedback] = useState(initial.feedback);
    const [saving, setSaving] = useState(null);
    const [status, setStatus] = useState(initial.final_score === null ? 'Under evaluation' : `Graded · ${initial.final_score}`);
    const [error, setError] = useState('');
    const [confirmSubmit, setConfirmSubmit] = useState(false);

    const groupTo = `/groups/${groupId}`;
    const activityTo = `${groupTo}/activities/${submission.activity.id}`;
    const duration = submission.duration_seconds ?? submission.time_limit_minutes * 60;
    const locked = submission.locked;

    // The AI's draft (pillars only) and your weighted score; the difference is "Your adjustments".
    const aiDraft = submission.ai_score;
    const yourScore = weighted(submission.criteria, (item) => (scores[item.id] === '' ? item.ai : Number(scores[item.id])));
    const missing = submission.criteria.filter((item) => scores[item.id] === '' && item.ai === null);

    function addNote(seconds) {
        const note = { id: Date.now(), time: seconds, text: '' };
        setNotes((items) => [...items, note].sort((a, b) => a.time - b.time));
        setEditingNoteId(note.id);
    }

    function updateNote(id, text) {
        setNotes((items) => items.map((note) => (note.id === id ? { ...note, text } : note)));
    }

    async function save(submit) {
        setSaving(submit ? 'submit' : 'draft');
        setError('');
        try {
            const saved = await saveGrade(groupId, submission.id, {
                scores: Object.fromEntries(
                    Object.entries(scores).map(([id, value]) => [id, value === '' ? null : Number(value)]),
                ),
                notes: notes.map(({ time, text }) => ({ time, text })),
                feedback,
                submit,
            });
            setSubmission(saved);
            if (submit) {
                setConfirmSubmit(false);
                navigate(saved.next_id ? `${groupTo}/review/${saved.next_id}` : activityTo);
                return;
            }
            setStatus('Draft saved');
        } catch (failure) {
            const fields = getFieldErrors(failure);
            setError(fields.scores ?? failure.response?.data?.message ?? 'Couldn’t save. Try again.');
            setConfirmSubmit(false);
        } finally {
            setSaving(null);
        }
    }

    return (
        <>
            <title>{`Evaluate ${submission.member} · Khameo`}</title>

            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
                <Link to="/groups" className="hover:text-ink">
                    Groups
                </Link>
                {' / '}
                <Link to={groupTo} className="hover:text-ink">
                    {submission.group}
                </Link>
                {' / '}
                <Link to={activityTo} className="hover:text-ink">
                    {submission.activity.title}
                </Link>
                {' / '}
                <span className="text-ink">{submission.member}</span>
            </nav>

            <div className="flex items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-[#B84A0F]">
                    {initials(submission.member)}
                </span>
                <div className="min-w-0 flex-1">
                    <h1 className="text-2xl leading-tight text-ink">Evaluate: {submission.member}</h1>
                    <p className="mt-1 text-xs text-muted">
                        {submission.activity.title} · {submission.activity.type} · {submission.unit} · submitted{' '}
                        {formatEventTime(submission.submitted_at)} · attempt {submission.attempt} of {submission.attempts}
                    </p>
                </div>
                <span className="text-xs font-semibold text-[#B84A0F]">{locked ? 'Results published' : status}</span>
                <Button
                    to={submission.previous_id ? `${groupTo}/review/${submission.previous_id}` : undefined}
                    variant="neutral"
                    size="sm"
                    disabled={!submission.previous_id}
                >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    Previous
                </Button>
                <Button
                    to={submission.next_id ? `${groupTo}/review/${submission.next_id}` : undefined}
                    variant="neutral"
                    size="sm"
                    disabled={!submission.next_id}
                >
                    Next
                    <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
            </div>

            <div className="mt-6 grid grid-cols-[1fr_340px] items-start gap-4">
                <div className="space-y-4">
                    <RecordingPanel submission={submission} duration={duration} notes={notes} onAddNote={locked ? null : addNote} />

                    {submission.telemetry.length > 0 && (
                        <Panel title="Delivery telemetry" action={<span className="text-xs text-muted">Measured from the audio by Khameo</span>}>
                            <div className="mt-3 grid grid-cols-4 gap-3">
                                {submission.telemetry.map((item) => (
                                    <div
                                        key={item.label}
                                        className={cn(
                                            'rounded-xl border p-3',
                                            item.warn ? 'border-accent/30 bg-accent-soft' : 'border-divider bg-canvas',
                                        )}
                                    >
                                        <p className="text-xs text-muted">{item.label}</p>
                                        <p className="mt-0.5 font-display text-xl text-ink">{item.value}</p>
                                        <p className={cn('mt-0.5 text-xs', item.warn ? 'text-[#B84A0F]' : 'text-muted')}>{item.note}</p>
                                    </div>
                                ))}
                            </div>
                        </Panel>
                    )}

                    <Panel title="Transcript" action={<Pill tone="warning">Fillers</Pill>}>
                        {submission.transcript.length > 0 ? (
                            <ul className="mt-3 space-y-3">
                                {submission.transcript.map((line, index) => {
                                    const end = submission.transcript[index + 1]?.time ?? Infinity;
                                    const hasNote = notes.some((note) => note.time >= line.time && note.time < end);
                                    return (
                                        <li key={line.time} className="flex items-start gap-4">
                                            <span className="w-8 shrink-0 text-xs text-muted tabular-nums">{formatSeconds(line.time)}</span>
                                            <p className="flex-1 text-sm text-ink">
                                                <HighlightFillers text={line.text} />
                                            </p>
                                            {hasNote && <Pill tone="warning">Note</Pill>}
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="mt-3 text-sm text-muted">The transcript shows once Khameo has processed the recording.</p>
                        )}
                    </Panel>

                    <Panel title={`Timestamp notes · ${notes.length}`} action={<span className="text-xs text-muted">Sorted by time</span>}>
                        {notes.length === 0 && <p className="mt-3 text-sm text-muted">Add a note at the playhead to mark a moment.</p>}
                        <ul className="mt-3">
                            {notes.map((note) => (
                                <li key={note.id} className="flex items-center gap-3 border-t border-divider py-3">
                                    <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-[#B84A0F] tabular-nums">
                                        {formatSeconds(note.time)}
                                    </span>
                                    {editingNoteId === note.id ? (
                                        <input
                                            autoFocus
                                            aria-label={`Note at ${formatSeconds(note.time)}`}
                                            value={note.text}
                                            maxLength={300}
                                            onChange={(event) => updateNote(note.id, event.target.value)}
                                            onKeyDown={(event) => event.key === 'Enter' && setEditingNoteId(null)}
                                            placeholder="Write a note for this moment"
                                            className="h-8 flex-1 rounded-lg border border-field px-2 text-sm text-ink outline-none focus:border-field-filled"
                                        />
                                    ) : (
                                        <span className="flex-1 text-sm text-ink">{note.text || 'Empty note'}</span>
                                    )}
                                    {!locked && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => setEditingNoteId(editingNoteId === note.id ? null : note.id)}
                                                className="text-xs font-semibold text-brand hover:underline"
                                            >
                                                {editingNoteId === note.id ? 'Done' : 'Edit'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setNotes((items) => items.filter((item) => item.id !== note.id))}
                                                className="text-xs font-semibold text-danger hover:underline"
                                            >
                                                Remove
                                            </button>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel
                        title="Overall feedback"
                        subtitle={`${submission.member.split(' ')[0]} sees this with the score once results are published.`}
                    >
                        <label htmlFor="overall-feedback" className="sr-only">
                            Overall feedback
                        </label>
                        <textarea
                            id="overall-feedback"
                            rows={3}
                            maxLength={2000}
                            value={feedback}
                            disabled={locked}
                            onChange={(event) => setFeedback(event.target.value)}
                            className="mt-3 w-full resize-none rounded-xl border border-field px-3 py-2.5 text-sm text-ink outline-none focus:border-field-filled disabled:bg-canvas"
                        />
                    </Panel>
                </div>

                <aside className="sticky top-8">
                    <Panel
                        title="Grading criteria"
                        subtitle="AI drafts the four pillars; change any you disagree with. Custom criteria are graded by hand."
                    >
                        <ul className="mt-3">
                            {submission.criteria.map((item) => (
                                <li key={item.id} className="flex items-center gap-2 border-b border-divider py-3">
                                    <span className="min-w-0 truncate text-sm font-semibold text-ink">{item.label}</span>
                                    <Pill>{item.weight}%</Pill>
                                    <span className="ml-auto text-xs text-[#3756A6]">{item.ai === null ? 'By hand' : `AI ${item.ai}`}</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        aria-label={`${item.label} score`}
                                        value={scores[item.id]}
                                        disabled={locked}
                                        onChange={(event) =>
                                            setScores((current) => ({ ...current, [item.id]: clampScore(event.target.value) }))
                                        }
                                        className={cn(
                                            'h-9 w-12 rounded-lg border text-center text-sm font-semibold text-ink outline-none focus:border-brand [&::-webkit-inner-spin-button]:appearance-none',
                                            scores[item.id] === '' && item.ai === null ? 'border-danger' : 'border-ink/60',
                                        )}
                                    />
                                </li>
                            ))}
                        </ul>

                        <dl className="mt-4 space-y-1.5 rounded-xl bg-canvas p-3 text-xs">
                            <SummaryRow label="AI draft · pillars" value={submission.ai_score ?? '—'} />
                            <SummaryRow
                                label="Your adjustments"
                                value={aiDraft === null ? '—' : `${yourScore - aiDraft >= 0 ? '+' : '−'}${Math.abs(yourScore - aiDraft)}`}
                            />
                            <div className="flex items-baseline justify-between pt-1">
                                <dt className="text-sm font-semibold text-ink">Final score</dt>
                                <dd className="font-display text-3xl text-brand-dark tabular-nums">
                                    {locked ? submission.final_score : yourScore}
                                </dd>
                            </div>
                        </dl>

                        {error && <p className="mt-3 text-xs text-danger">{error}</p>}

                        {locked ? (
                            <p className="mt-4 text-xs text-muted">
                                Graded by {submission.graded_by ?? 'staff'}. Results are published, so the grade can’t change.
                            </p>
                        ) : (
                            <>
                                <Button
                                    size="sm"
                                    className="mt-4 w-full"
                                    disabled={missing.length > 0 || Boolean(saving)}
                                    onClick={() => setConfirmSubmit(true)}
                                >
                                    {submission.final_score === null ? 'Submit grade' : 'Update grade'}
                                </Button>
                                {missing.length > 0 && (
                                    <p className="mt-2 text-xs text-danger">Score {missing.map((item) => item.label).join(', ')} first.</p>
                                )}
                                <Button
                                    variant="neutral"
                                    size="sm"
                                    className="mt-2 w-full"
                                    loading={saving === 'draft'}
                                    loadingText="Saving…"
                                    disabled={Boolean(saving)}
                                    onClick={() => save(false)}
                                >
                                    Save draft
                                </Button>
                            </>
                        )}
                    </Panel>
                </aside>
            </div>

            <ConfirmDialog
                open={confirmSubmit}
                title={`Submit grade for ${submission.member}?`}
                confirmLabel="Submit grade"
                variant="primary"
                loading={saving === 'submit'}
                loadingText="Submitting…"
                onConfirm={() => save(true)}
                onCancel={() => setConfirmSubmit(false)}
            >
                Final score {yourScore}. They see the score, your notes and your feedback once the Primary Host publishes
                the Unit’s results.
            </ConfirmDialog>
        </>
    );
}

/**
 * Prompt, timing boxes and the playhead with note markers. The recording itself streams from the Brain
 * (stream only, no download); here you move the playhead to place timestamp notes.
 */
function RecordingPanel({ submission, duration, notes, onAddNote }) {
    const [playhead, setPlayhead] = useState(0);
    const progress = duration ? playhead / duration : 0;

    const facts = [
        ['Answer length', formatSeconds(submission.duration_seconds)],
        ['Time limit', `${submission.time_limit_minutes}:00`],
        ['Attempt', `${submission.attempt} of ${submission.attempts}`],
    ];

    return (
        <Panel title="Recording and prompt" action={<Pill>Stream only · no download</Pill>}>
            <div className="mt-3 rounded-xl bg-accent-soft/60 p-4">
                <p className="text-xs font-semibold text-[#B84A0F]">PROMPT · shown when they pressed Start</p>
                <p className="mt-1 text-lg text-ink">{submission.prompt ?? '—'}</p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
                {facts.map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-divider px-3 py-2">
                        <p className="text-xs text-muted">{label}</p>
                        <p className="text-sm font-semibold text-ink">{value}</p>
                    </div>
                ))}
            </div>

            <div className="mt-4 flex items-center gap-4">
                {/* Clicking the bar moves the playhead there. */}
                <button
                    type="button"
                    aria-label="Move the playhead"
                    onClick={(event) => {
                        const box = event.currentTarget.getBoundingClientRect();
                        setPlayhead(Math.round(((event.clientX - box.left) / box.width) * duration));
                    }}
                    className="relative flex h-10 flex-1 items-center gap-[3px]"
                >
                    {notes.map((note) => (
                        <span
                            key={note.id}
                            aria-hidden="true"
                            className="absolute -top-1.5 size-2 -translate-x-1/2 rounded-full bg-accent"
                            style={{ left: `${(note.time / duration) * 100}%` }}
                        />
                    ))}
                    {WAVE_BARS.map((height, index) => (
                        <span
                            key={index}
                            aria-hidden="true"
                            className={cn('flex-1 rounded-full', index / WAVE_BARS.length < progress ? 'bg-brand-dark' : 'bg-line')}
                            style={{ height: `${height}%` }}
                        />
                    ))}
                </button>

                <span className="shrink-0 text-xs font-semibold text-ink tabular-nums">
                    {formatSeconds(playhead)} / {formatSeconds(duration)}
                </span>
                {onAddNote && (
                    <Button variant="ghostBrand" size="sm" className="bg-brand-soft" onClick={() => onAddNote(playhead)}>
                        <Plus aria-hidden="true" className="size-4" />
                        Note at playhead
                    </Button>
                )}
            </div>
        </Panel>
    );
}

function HighlightFillers({ text }) {
    return text.split(FILLER_PATTERN).map((part, index) =>
        FILLERS.includes(part.toLowerCase()) ? (
            <mark key={index} className="bg-transparent font-semibold text-accent">
                {part}
            </mark>
        ) : (
            part
        ),
    );
}

function SummaryRow({ label, value }) {
    return (
        <div className="flex justify-between gap-3">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold text-ink tabular-nums">{value}</dd>
        </div>
    );
}

/** Keeps a typed score between 0 and 100; an empty box stays empty. */
function clampScore(value) {
    if (value === '') return '';
    return Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
}

/** Σ(score × weight) / Σ(weight), rounded. Criteria without a score count as 0; null when nothing is scored. */
function weighted(criteria, scoreOf) {
    const scored = criteria.filter((item) => scoreOf(item) !== null && scoreOf(item) !== undefined);
    if (scored.length === 0) return null;
    const totalWeight = criteria.reduce((sum, item) => sum + item.weight, 0);
    return Math.round(criteria.reduce((sum, item) => sum + (scoreOf(item) ?? 0) * item.weight, 0) / totalWeight);
}

const FILLERS = ['um', 'uh', 'like'];
const FILLER_PATTERN = /\b(um|uh|like)\b/gi;

// Decorative waveform heights (percent).
const WAVE_BARS = Array.from({ length: 70 }, (_, index) => 30 + ((index * 37) % 70));
