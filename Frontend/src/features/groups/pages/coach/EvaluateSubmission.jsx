// FRONTEND ONLY: a Coach grades one submission (/groups/:groupId/review/:submissionId). Sample data is at the bottom.
// No real audio, and nothing is saved: scores, notes and feedback live on this screen only.

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Plus } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

/** Finds the submission, or explains that only the sample one has data. */
export default function EvaluateSubmission() {
    const { groupId, submissionId } = useParams();
    const submission = SAMPLE_SUBMISSIONS[submissionId];
    const queueTo = `/groups/${groupId}`;

    if (!submission) {
        return (
            <section className="mx-auto max-w-[560px] py-16 text-center">
                <title>Evaluate · Khameo</title>
                <h1 className="text-[28px] leading-tight text-ink">Not built yet</h1>
                <p className="mt-2 text-sm text-muted">Only Joel Mercado’s submission has sample data.</p>
                <Button to={queueTo} variant="secondary" className="mt-6">
                    Back to Review queue
                </Button>
            </section>
        );
    }

    // `key` resets the screen when Previous / Next opens another submission.
    return <EvaluateView key={submissionId} submission={submission} groupId={groupId} />;
}

/** The grading screen: recording, telemetry, transcript, notes and feedback on the left; scores on the right. */
function EvaluateView({ submission, groupId }) {
    const navigate = useNavigate();
    const [scores, setScores] = useState(() =>
        Object.fromEntries(submission.criteria.map((item) => [item.id, item.yours ?? item.ai])),
    );
    const [notes, setNotes] = useState(submission.notes);
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [feedback, setFeedback] = useState(submission.feedback);
    const [status, setStatus] = useState('Under evaluation');
    const [confirmSubmit, setConfirmSubmit] = useState(false);

    const queueTo = `/groups/${groupId}`;
    const position = QUEUE_ORDER.indexOf(submission.id);
    const previousId = QUEUE_ORDER[position - 1];
    const nextId = QUEUE_ORDER[position + 1];

    // Weighted average of the AI's scores and of yours; the difference is "Your adjustments".
    const aiDraft = weightedScore(submission.criteria, (item) => item.ai);
    const yourScore = weightedScore(submission.criteria, (item) => scores[item.id]);
    const adjustment = yourScore - aiDraft;
    const finalScore = Math.max(0, yourScore - submission.latePenalty);

    function addNote(seconds) {
        const note = { id: Date.now(), time: seconds, text: '' };
        setNotes((items) => [...items, note].sort((a, b) => a.time - b.time));
        setEditingNoteId(note.id);
    }

    function updateNote(id, text) {
        setNotes((items) => items.map((note) => (note.id === id ? { ...note, text } : note)));
    }

    // FRONTEND ONLY: nothing is saved; it just goes back to the Review queue.
    // Replace with the backend "finalize evaluation" call.
    function submitGrade() {
        setConfirmSubmit(false);
        navigate(queueTo);
    }

    return (
        <section>
            <title>{`Evaluate ${submission.member} · Khameo`}</title>

            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
                <Link to="/groups" className="hover:text-ink">
                    Groups
                </Link>
                {' / '}
                <Link to={queueTo} className="hover:text-ink">
                    {submission.groupName}
                </Link>
                {' / '}
                <Link to={queueTo} className="hover:text-ink">
                    Review queue
                </Link>
                {` / ${submission.activity} / `}
                <span className="text-ink">{submission.member}</span>
            </nav>

            <div className="flex items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-[#B84A0F]">
                    {initials(submission.member)}
                </span>
                <div className="min-w-0 flex-1">
                    <h1 className="text-2xl leading-tight text-ink">Evaluate: {submission.member}</h1>
                    <p className="mt-1 text-xs text-muted">{submission.details}</p>
                </div>
                <span className="text-xs font-semibold text-[#B84A0F]">{status}</span>
                <Button
                    to={previousId ? `/groups/${groupId}/review/${previousId}` : undefined}
                    variant="neutral"
                    size="sm"
                    disabled={!previousId}
                >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    Previous
                </Button>
                <Button
                    to={nextId ? `/groups/${groupId}/review/${nextId}` : undefined}
                    variant="neutral"
                    size="sm"
                    disabled={!nextId}
                >
                    Next
                    <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
            </div>

            <div className="mt-6 grid grid-cols-[1fr_340px] items-start gap-4">
                <div className="space-y-4">
                    <RecordingPanel submission={submission} notes={notes} onAddNote={addNote} />
                    <TelemetryPanel telemetry={submission.telemetry} />
                    <TranscriptPanel transcript={submission.transcript} notes={notes} />

                    <Panel
                        title={`Timestamp notes · ${notes.length}`}
                        action={<span className="text-xs text-muted">Sorted by time</span>}
                    >
                        <ul className="mt-3">
                            {notes.map((note) => (
                                <li key={note.id} className="flex items-center gap-3 border-t border-divider py-3">
                                    <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-[#B84A0F] tabular-nums">
                                        {formatTime(note.time)}
                                    </span>
                                    {editingNoteId === note.id ? (
                                        <input
                                            autoFocus
                                            aria-label={`Note at ${formatTime(note.time)}`}
                                            value={note.text}
                                            onChange={(event) => updateNote(note.id, event.target.value)}
                                            onKeyDown={(event) => event.key === 'Enter' && setEditingNoteId(null)}
                                            placeholder="Write a note for this moment"
                                            className="h-8 flex-1 rounded-lg border border-field px-2 text-sm text-ink outline-none focus:border-field-filled"
                                        />
                                    ) : (
                                        <span className="flex-1 text-sm text-ink">{note.text || 'Empty note'}</span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setEditingNoteId(editingNoteId === note.id ? null : note.id)}
                                        className="text-xs font-semibold text-brand hover:underline"
                                    >
                                        {editingNoteId === note.id ? 'Done' : 'Edit'}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel
                        title="Overall feedback from your coach"
                        subtitle={`${firstName(submission.member)} sees this with the score after you finalize.`}
                    >
                        <label htmlFor="overall-feedback" className="sr-only">
                            Overall feedback
                        </label>
                        <textarea
                            id="overall-feedback"
                            rows={3}
                            value={feedback}
                            onChange={(event) => setFeedback(event.target.value)}
                            className="mt-3 w-full resize-none rounded-xl border border-field px-3 py-2.5 text-sm text-ink outline-none focus:border-field-filled"
                        />
                    </Panel>
                </div>

                <aside className="sticky top-8">
                    <Panel
                        title="Grading criteria"
                        subtitle="One question is one section, so these pillars are the section score. AI drafts each score; change any you disagree with."
                        action={<Pill tone="success">Pinned</Pill>}
                    >
                        <ul className="mt-3">
                            {submission.criteria.map((item) => (
                                <li key={item.id} className="flex items-center gap-2 border-b border-divider py-3">
                                    <span className="text-sm font-semibold text-ink">{item.label}</span>
                                    <Pill>{item.weight}%</Pill>
                                    <span className="ml-auto text-xs text-[#3756A6]">AI {item.ai}</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        aria-label={`${item.label} score`}
                                        value={scores[item.id]}
                                        onChange={(event) =>
                                            setScores((current) => ({
                                                ...current,
                                                [item.id]: clampScore(event.target.value),
                                            }))
                                        }
                                        className="h-9 w-12 rounded-lg border border-ink/60 text-center text-sm font-semibold text-ink outline-none focus:border-brand [&::-webkit-inner-spin-button]:appearance-none"
                                    />
                                </li>
                            ))}
                        </ul>

                        <dl className="mt-4 space-y-1.5 rounded-xl bg-canvas p-3 text-xs">
                            <SummaryRow label="AI draft · standard criteria" value={aiDraft} />
                            <SummaryRow
                                label="Your adjustments"
                                value={adjustment >= 0 ? `+${adjustment}` : `−${Math.abs(adjustment)}`}
                            />
                            {submission.latePenalty > 0 && (
                                <SummaryRow
                                    label={`Late penalty · ${submission.lateBy}`}
                                    value={`−${submission.latePenalty}`}
                                    danger
                                />
                            )}
                            <div className="flex items-baseline justify-between pt-1">
                                <dt className="text-sm font-semibold text-ink">Final score</dt>
                                <dd className="font-display text-3xl text-brand-dark tabular-nums">{finalScore}</dd>
                            </div>
                        </dl>

                        <Button size="sm" className="mt-4 w-full" onClick={() => setConfirmSubmit(true)}>
                            Submit grade
                        </Button>
                        {/* FRONTEND ONLY: the draft stays on this screen only. */}
                        <Button
                            variant="neutral"
                            size="sm"
                            className="mt-2 w-full"
                            onClick={() => setStatus('Draft saved')}
                        >
                            Save draft
                        </Button>
                    </Panel>
                </aside>
            </div>

            <ConfirmDialog
                open={confirmSubmit}
                title={`Submit grade for ${submission.member}?`}
                confirmLabel="Submit grade"
                variant="primary"
                onConfirm={submitGrade}
                onCancel={() => setConfirmSubmit(false)}
            >
                Final score {finalScore}. {firstName(submission.member)} sees the score, your notes and your feedback
                once you submit.
            </ConfirmDialog>
        </section>
    );
}

/** Prompt, timing boxes and the player with note markers. Playing only moves the playhead; there's no real audio. */
function RecordingPanel({ submission, notes, onAddNote }) {
    const { recording } = submission;
    const [playhead, setPlayhead] = useState(recording.startAt);
    const [playing, setPlaying] = useState(false);
    // Stops by itself at the end of the recording.
    const isPlaying = playing && playhead < recording.duration;

    // FRONTEND ONLY: fake playback, one second per second.
    useEffect(() => {
        if (!isPlaying) return undefined;
        const timer = setInterval(() => {
            setPlayhead((seconds) => Math.min(seconds + 1, recording.duration));
        }, 1000);
        return () => clearInterval(timer);
    }, [isPlaying, recording.duration]);

    const progress = playhead / recording.duration;

    return (
        <Panel
            title="Recording and prompt"
            action={
                <div className="flex gap-2">
                    <Pill>Stream only · no download</Pill>
                    <Pill tone="success">Prompt shown at start</Pill>
                </div>
            }
        >
            <div className="mt-3 rounded-xl bg-accent-soft/60 p-4">
                <p className="text-xs font-semibold text-[#B84A0F]">PROMPT · he saw this when he pressed Start</p>
                <p className="mt-1 text-lg text-ink">{submission.prompt}</p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
                {recording.facts.map((fact) => (
                    <div key={fact.label} className="rounded-xl border border-divider px-3 py-2">
                        <p className="text-xs text-muted">{fact.label}</p>
                        <p className="text-sm font-semibold text-ink">{fact.value}</p>
                    </div>
                ))}
            </div>

            <div className="mt-4 flex items-center gap-4">
                <button
                    type="button"
                    onClick={() => {
                        if (playhead >= recording.duration) setPlayhead(0);
                        setPlaying(!isPlaying);
                    }}
                    aria-label={isPlaying ? 'Pause recording' : 'Play recording'}
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-dark text-white"
                >
                    {isPlaying ? (
                        <Pause aria-hidden="true" className="size-4 fill-current" />
                    ) : (
                        <Play aria-hidden="true" className="size-4 fill-current" />
                    )}
                </button>

                {/* Clicking the waveform moves the playhead there. */}
                <button
                    type="button"
                    aria-label="Seek"
                    onClick={(event) => {
                        const box = event.currentTarget.getBoundingClientRect();
                        setPlayhead(Math.round(((event.clientX - box.left) / box.width) * recording.duration));
                    }}
                    className="relative flex h-10 flex-1 items-center gap-[3px]"
                >
                    {notes.map((note) => (
                        <span
                            key={note.id}
                            aria-hidden="true"
                            className="absolute -top-1.5 size-2 -translate-x-1/2 rounded-full bg-accent"
                            style={{ left: `${(note.time / recording.duration) * 100}%` }}
                        />
                    ))}
                    {WAVE_BARS.map((height, index) => (
                        <span
                            key={index}
                            aria-hidden="true"
                            className={cn(
                                'flex-1 rounded-full',
                                index / WAVE_BARS.length < progress ? 'bg-brand-dark' : 'bg-line',
                            )}
                            style={{ height: `${height}%` }}
                        />
                    ))}
                </button>

                <span className="shrink-0 text-xs font-semibold text-ink tabular-nums">
                    {formatTime(playhead)} / {formatTime(recording.duration)}
                </span>
                <Button variant="ghostBrand" size="sm" className="bg-brand-soft" onClick={() => onAddNote(playhead)}>
                    <Plus aria-hidden="true" className="size-4" />
                    Note at playhead
                </Button>
            </div>
        </Panel>
    );
}

/** Numbers measured from the audio. Tiles outside the target are orange. */
function TelemetryPanel({ telemetry }) {
    return (
        <Panel
            title="Delivery telemetry"
            action={<span className="text-xs text-muted">Measured from the audio by Khameo</span>}
        >
            <div className="mt-3 grid grid-cols-4 gap-3">
                {telemetry.map((item) => (
                    <div
                        key={item.label}
                        className={cn(
                            'rounded-xl border p-3',
                            item.warn ? 'border-accent/30 bg-accent-soft' : 'border-divider bg-canvas',
                        )}
                    >
                        <p className="text-xs text-muted">{item.label}</p>
                        <p className="mt-0.5 font-display text-xl text-ink">{item.value}</p>
                        <p className={cn('mt-0.5 text-xs', item.warn ? 'text-[#B84A0F]' : 'text-muted')}>
                            {item.note}
                        </p>
                    </div>
                ))}
            </div>
        </Panel>
    );
}

/** Transcript with filler words in orange, and a "Note" tag on lines that have a note. */
function TranscriptPanel({ transcript, notes }) {
    return (
        <Panel title="Transcript" action={<Pill tone="warning">Fillers</Pill>}>
            <ul className="mt-3 space-y-3">
                {transcript.map((line, index) => {
                    const end = transcript[index + 1]?.time ?? Infinity;
                    const hasNote = notes.some((note) => note.time >= line.time && note.time < end);

                    return (
                        <li key={line.time} className="flex items-start gap-4">
                            <span className="w-8 shrink-0 text-xs text-muted tabular-nums">{formatTime(line.time)}</span>
                            <p className="flex-1 text-sm text-ink">
                                <HighlightFillers text={line.text} />
                            </p>
                            {hasNote && <Pill tone="warning">Note</Pill>}
                        </li>
                    );
                })}
            </ul>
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

function SummaryRow({ label, value, danger = false }) {
    return (
        <div className="flex justify-between gap-3">
            <dt className="text-muted">{label}</dt>
            <dd className={cn('font-semibold tabular-nums', danger ? 'text-danger' : 'text-ink')}>{value}</dd>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** 65 → "1:05" */
function formatTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function initials(name) {
    return name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

function firstName(name) {
    return name.split(' ')[0];
}

/** Keeps a typed score between 0 and 100. */
function clampScore(value) {
    return Math.min(100, Math.max(0, Number(value) || 0));
}

/** Weighted average of the criteria, rounded: Σ(score × weight) / Σ(weight). */
function weightedScore(criteria, scoreOf) {
    const totalWeight = criteria.reduce((sum, item) => sum + item.weight, 0);
    const total = criteria.reduce((sum, item) => sum + scoreOf(item) * item.weight, 0);
    return Math.round(total / totalWeight);
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

const FILLERS = ['um', 'uh', 'like'];
const FILLER_PATTERN = /\b(um|uh|like)\b/gi;

// Decorative waveform heights (percent).
const WAVE_BARS = Array.from({ length: 70 }, (_, index) => 30 + ((index * 37) % 70));

// Same order as the Review queue, for Previous / Next (ids match CoachReviewQueue).
const QUEUE_ORDER = ['1', '2', '3', '4', '5', '6', '7'];

const SAMPLE_SUBMISSIONS = {
    1: {
        id: '1',
        groupName: 'Bulacan Speakers Guild',
        member: 'Joel Mercado',
        activity: 'Informative speech',
        details: 'Informative speech · Practice question · Submitted Oct 22 · due Oct 21 · Attempt 2 of 2 (his pick)',
        prompt: 'In 60 seconds, hook us on a product you use every day.',
        latePenalty: 10,
        lateBy: '1 day',
        recording: {
            duration: 65,
            startAt: 34,
            facts: [
                { label: 'Prep time used', value: '24 of 30 s' },
                { label: 'Answer length', value: '1:05 · limit 1:00' },
                { label: 'Started answering', value: '0:03 after prompt' },
            ],
        },
        telemetry: [
            { label: 'Pace', value: '164 wpm', note: 'Target 130–160', warn: true },
            { label: 'Filler words', value: '6', note: '5.5 per minute', warn: true },
            { label: 'Long pauses', value: '0', note: 'Over 2 seconds' },
            { label: 'Volume', value: 'Strong', note: '94% within range' },
            { label: 'Pitch variety', value: 'Lively', note: 'Good energy' },
            { label: 'Speaking time', value: '1:05', note: 'Limit 1:00 · 5 s over', warn: true },
            { label: 'Hook in first 10 s', value: 'Yes', note: 'Question at 0:02' },
            { label: 'Words', value: '178', note: 'Clear on 92%' },
        ],
        transcript: [
            { time: 0, text: 'Okay so, um, how many times did you check your phone today?' },
            { time: 12, text: 'For me it was, like, forty times, and half of that was my notes app.' },
            { time: 34, text: 'So I switched to a paper card in my pocket, and, um, it changed my mornings.' },
            { time: 58, text: 'Try it for one week. Thank you.' },
        ],
        notes: [
            { id: 1, time: 0, text: 'Great hook question. Drop “okay so” and start with it.' },
            { id: 2, time: 34, text: 'You speed up here, about 175 wpm. Breathe before the switch.' },
            { id: 3, time: 58, text: 'Good short close, but you ran 5 seconds over.' },
        ],
        feedback:
            'Your opening question hooks us right away, and your energy is great. Start straight with the question, ' +
            'slow down at the switch to the paper card, and trim one sentence so you finish under a minute.',
        // `ai` is the AI's draft score; `yours` is what the Coach already changed it to (their saved draft).
        criteria: [
            { id: 'content', label: 'Content', weight: 30, ai: 72, yours: 76 },
            { id: 'delivery', label: 'Delivery', weight: 20, ai: 66, yours: 70 },
            { id: 'structure', label: 'Structure', weight: 25, ai: 72, yours: 72 },
            { id: 'engagement', label: 'Engagement', weight: 15, ai: 74, yours: 74 },
        ],
    },
};