// FRONTEND ONLY: create or edit an activity in a public group, inside the group's tabs.
// New: /groups/:groupId/activities/compose. Edit a draft: /groups/:groupId/activities/:activityId/edit.
// Used by the Coach, the Primary Host and Co-Hosts. Sample drafts are at the bottom. No backend calls.
// BACKEND: load the draft by `activityId` (same shape as SAMPLE_DRAFTS), autosave the form while editing,
// and on the last step send it: the Coach sends it for publishing, a Primary Host or Co-Host publishes it.

import { useEffect, useState } from 'react';
import { ChevronLeft, Lock, Plus, X } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import { useAuth } from '../../../../hooks/useAuth';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';

const LIMITS = { name: 60, question: 150, questions: 3 };

const THINK_TIMES = ['No think time', '10 seconds', '15 seconds', '30 seconds'];
const ANSWER_TIMES = ['0:30 per question', '1:00 per question', '2:00 per question', '3:00 per question'];
const ATTEMPTS = ['Up to 1', 'Up to 2', 'Up to 3'];
const WAITLIST = ['On · first in line gets released slots', 'Off'];

// Rules every activity in a public group follows (shown, not editable).
const FIXED_RULES = [
    'Question type only',
    'Audio only · no camera',
    'Overall coach feedback · 500 characters',
    'Clap only',
    'No scores or grading',
    'Only members who join can see it',
    'Posted to Feed when published',
];

const STEPS = ['Set up', 'Review and publish'];

const fieldClass =
    'h-11 w-full rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none focus:border-brand';

/** Step 1: the form. Step 2: a read-only review, then send (Coach) or publish (Primary Host / Co-Host). */
export default function PublicActivityEditor() {
    const { groupId, activityId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const { user } = useAuth();
    const isNew = !activityId;
    const draft = isNew ? EMPTY_DRAFT : SAMPLE_DRAFTS[activityId];
    const activitiesPath = `/groups/${groupId}/activities`;
    const isCoach = group.role === 'publicCoach';
    const maxSlots = Math.floor(group.memberCount / 2);

    const [form, setForm] = useState(draft);
    const [step, setStep] = useState(1);
    const [done, setDone] = useState(false);

    // Breadcrumb: "Activities / New activity" or "Activities / Impromptu Monday / Edit".
    useEffect(() => {
        setPageCrumb(isNew ? 'Activities / New activity' : `Activities / ${draft?.name ?? 'Activity'} / Edit`);
        return () => setPageCrumb(null);
    }, [isNew, draft, setPageCrumb]);

    if (!draft) {
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm font-semibold text-ink">Activity not found</p>
                <Button to={activitiesPath} variant="secondary" size="sm" className="mt-4">
                    Back to activities
                </Button>
            </Panel>
        );
    }

    const coachName = isCoach ? `You (${user?.display_name || user?.name || 'Coach'})` : SAMPLE_GROUP_COACH;
    const questions = form.questions.filter((question) => question.trim());
    const slots = Number(form.slots);
    const errors = {
        name: !form.name.trim() ? 'Give the activity a name.' : '',
        questions: questions.length === 0 ? 'Add at least one question.' : '',
        slots: !Number.isInteger(slots) || slots < 1 || slots > maxSlots ? `Use 1 to ${maxSlots} slots.` : '',
        due: !form.due ? 'Pick a due date.' : '',
    };
    const isValid = Object.values(errors).every((error) => !error);
    const changed = JSON.stringify(form) !== JSON.stringify(draft);

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
    }

    function updateQuestion(index, value) {
        setForm((values) => ({
            ...values,
            questions: values.questions.map((question, i) => (i === index ? value : question)),
        }));
    }

    function removeQuestion(index) {
        setForm((values) => ({ ...values, questions: values.questions.filter((_, i) => i !== index) }));
    }

    function addQuestion() {
        setForm((values) => ({ ...values, questions: [...values.questions, ''] }));
    }

    // FRONTEND ONLY: nothing is sent. BACKEND: send the activity, then show this confirmation.
    function submit() {
        setDone(true);
    }

    return (
        <div className="space-y-4">
            <Link
                to={activitiesPath}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
            >
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                All activities
            </Link>

            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">{isNew ? 'New activity' : 'Edit activity'}</h2>
                <ol className="ml-auto flex gap-1 rounded-full bg-divider/70 p-1 text-xs">
                    {STEPS.map((label, index) => (
                        <li
                            key={label}
                            aria-current={step === index + 1 ? 'step' : undefined}
                            className={cn(
                                'rounded-full px-3 py-1',
                                step === index + 1 ? 'bg-brand font-semibold text-white' : 'text-muted',
                            )}
                        >
                            {index + 1} {label}
                        </li>
                    ))}
                </ol>
            </div>

            <div className="grid grid-cols-[1fr_260px] items-start gap-4">
                {step === 1 ? (
                    <Panel>
                        <Label text="Activity name" count={`${form.name.length} / ${LIMITS.name}`} />
                        <input
                            value={form.name}
                            maxLength={LIMITS.name}
                            onChange={(event) => update('name', event.target.value)}
                            aria-label="Activity name"
                            className={fieldClass}
                        />
                        <FieldError text={changed && errors.name} />

                        <Label
                            text="Questions"
                            count={`${form.questions.length} of ${LIMITS.questions} · ${LIMITS.question} characters each · shown one at a time`}
                            className="mt-5"
                        />
                        <ol className="space-y-2">
                            {form.questions.map((question, index) => (
                                <li
                                    key={index}
                                    className="flex items-center gap-2 rounded-xl border border-divider px-3"
                                >
                                    <span className="text-xs font-semibold text-brand">{index + 1}.</span>
                                    <input
                                        value={question}
                                        maxLength={LIMITS.question}
                                        placeholder="Write a question"
                                        aria-label={`Question ${index + 1}`}
                                        onChange={(event) => updateQuestion(index, event.target.value)}
                                        className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
                                    />
                                    <span className="text-[11px] text-muted tabular-nums">
                                        {question.length}/{LIMITS.question}
                                    </span>
                                    {form.questions.length > 1 && (
                                        <button
                                            type="button"
                                            aria-label={`Remove question ${index + 1}`}
                                            onClick={() => removeQuestion(index)}
                                            className="rounded p-1 text-muted hover:bg-canvas hover:text-ink"
                                        >
                                            <X aria-hidden="true" className="size-3.5" />
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ol>
                        {form.questions.length < LIMITS.questions && (
                            <button
                                type="button"
                                onClick={addQuestion}
                                className="mt-2 flex h-10 w-full items-center justify-center gap-1 rounded-xl border border-dashed border-brand/50 text-xs font-semibold text-brand hover:bg-brand-soft"
                            >
                                <Plus aria-hidden="true" className="size-3.5" />
                                Add question
                            </button>
                        )}
                        <p className="mt-2 text-xs text-muted">
                            Add up to {LIMITS.questions} questions. Need just one prompt? Keep a single question.
                        </p>
                        <FieldError text={changed && errors.questions} />

                        <div className="mt-5 grid grid-cols-3 gap-3">
                            <SelectField
                                label="Think time"
                                value={form.thinkTime}
                                options={THINK_TIMES}
                                onChange={(value) => update('thinkTime', value)}
                            />
                            <SelectField
                                label="Answer time"
                                value={form.answerTime}
                                options={ANSWER_TIMES}
                                onChange={(value) => update('answerTime', value)}
                            />
                            <SelectField
                                label="Attempts"
                                value={form.attempts}
                                options={ATTEMPTS}
                                hint="Members submit one."
                                onChange={(value) => update('attempts', value)}
                            />
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div>
                                <Label text="Slots" />
                                <input
                                    type="number"
                                    min={1}
                                    max={maxSlots}
                                    value={form.slots}
                                    onChange={(event) => update('slots', event.target.value)}
                                    aria-label="Slots"
                                    aria-invalid={Boolean(errors.slots)}
                                    className={cn(fieldClass, 'aria-invalid:border-danger')}
                                />
                                <p className="mt-1 text-xs text-muted">
                                    Max {maxSlots} · 50% of the group’s {group.memberCount} members
                                </p>
                                <FieldError text={errors.slots} />
                            </div>
                            <div>
                                <Label text="Due" />
                                <input
                                    type="datetime-local"
                                    value={form.due}
                                    onChange={(event) => update('due', event.target.value)}
                                    aria-label="Due"
                                    className={fieldClass}
                                />
                                <FieldError text={changed && errors.due} />
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div>
                                <Label text="Coach for feedback" />
                                <input
                                    value={coachName}
                                    readOnly
                                    aria-label="Coach for feedback"
                                    className={cn(fieldClass, 'bg-canvas')}
                                />
                                <p className="mt-1 text-xs text-muted">
                                    {isCoach ? 'You give' : 'The Coach gives'} overall text feedback on every
                                    submission.
                                </p>
                            </div>
                            <SelectField
                                label="Waitlist"
                                value={form.waitlist}
                                options={WAITLIST}
                                onChange={(value) => update('waitlist', value)}
                            />
                        </div>

                        <div className="mt-6 flex items-center gap-2">
                            <Button to={activitiesPath} variant="neutral" size="sm">
                                Cancel
                            </Button>
                            {/* FRONTEND ONLY: nothing is saved yet. BACKEND: autosave the draft while typing. */}
                            {changed && <span className="ml-auto text-xs text-muted">Draft saved just now</span>}
                            <Button
                                size="sm"
                                className={changed ? undefined : 'ml-auto'}
                                disabled={!isValid}
                                onClick={() => setStep(2)}
                            >
                                Continue to review
                            </Button>
                        </div>
                    </Panel>
                ) : (
                    <Panel title={form.name}>
                        <dl className="mt-3">
                            {[
                                ['Questions', questions.map((question, index) => `${index + 1}. ${question}`)],
                                ['Think time', form.thinkTime],
                                ['Answer time', form.answerTime],
                                ['Attempts', form.attempts],
                                ['Slots', `${slots} · waitlist ${form.waitlist === 'Off' ? 'off' : 'on'}`],
                                ['Due', formatDue(form.due)],
                                ['Coach', coachName],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="grid grid-cols-[120px_1fr] gap-4 border-t border-divider py-3"
                                >
                                    <dt className="text-sm text-muted">{label}</dt>
                                    <dd className="text-sm text-ink">
                                        {Array.isArray(value)
                                            ? value.map((line) => (
                                                  <p key={line} className="not-first:mt-1">
                                                      {line}
                                                  </p>
                                              ))
                                            : value}
                                    </dd>
                                </div>
                            ))}
                        </dl>

                        {done ? (
                            <>
                                <Alert
                                    variant="success"
                                    title={isCoach ? 'Sent for publishing' : 'Published'}
                                    className="mt-4"
                                >
                                    {isCoach
                                        ? 'The Primary Host or a Co-Host will review and publish it.'
                                        : `Members of ${group.name} can now join and take a slot.`}
                                </Alert>
                                <div className="mt-4 flex justify-end">
                                    <Button to={activitiesPath} size="sm">
                                        Back to activities
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <div className="mt-4 flex items-center gap-2">
                                <Button variant="neutral" size="sm" onClick={() => setStep(1)}>
                                    Back to edit
                                </Button>
                                <Button size="sm" className="ml-auto" onClick={submit}>
                                    {isCoach ? 'Send for publishing' : 'Publish'}
                                </Button>
                            </div>
                        )}
                    </Panel>
                )}

                <aside className="space-y-4">
                    <section className="rounded-card border border-divider bg-canvas p-4">
                        <h3 className="text-sm font-semibold text-ink">Fixed for public groups</h3>
                        <p className="mt-1 text-xs text-muted">
                            These apply to every activity in {group.name} and can’t be changed here.
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                            {FIXED_RULES.map((rule) => (
                                <li
                                    key={rule}
                                    className="flex items-center gap-1 rounded-full border border-divider bg-white px-2 py-0.5 text-[11px] text-ink"
                                >
                                    <Lock aria-hidden="true" className="size-3 text-muted" />
                                    {rule}
                                </li>
                            ))}
                        </ul>
                    </section>

                    <Panel title="Slots">
                        <p className="mt-2 text-xs text-muted">
                            Each activity owns its slots. Members join the activity to take one. Unused slots release
                            before the deadline to the waitlist.
                        </p>
                    </Panel>
                </aside>
            </div>
        </div>
    );
}

/** Field label with an optional counter on the right. */
function Label({ text, count, className }) {
    return (
        <p className={cn('mb-2 flex justify-between text-xs font-semibold text-ink', className)}>
            {text}
            {count && <span className="font-normal text-muted tabular-nums">{count}</span>}
        </p>
    );
}

/** A labelled dropdown. */
function SelectField({ label, value, options, hint, onChange }) {
    return (
        <label className="block">
            <span className="mb-2 block text-xs font-semibold text-ink">{label}</span>
            <select value={value} onChange={(event) => onChange(event.target.value)} className={fieldClass}>
                {options.map((option) => (
                    <option key={option}>{option}</option>
                ))}
            </select>
            {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
        </label>
    );
}

function FieldError({ text }) {
    return text ? <p className="mt-1 text-xs text-danger">{text}</p> : null;
}

/** "2026-11-02T23:59" → "Mon, Nov 2, 11:59 PM". */
function formatDue(value) {
    if (!value) return '—';
    return new Date(value).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// `due` uses the datetime-local format (YYYY-MM-DDTHH:mm). Select values match the option lists above.
// ---------------------------------------------------------------------------

// The group's Coach, shown to a Primary Host or Co-Host.
const SAMPLE_GROUP_COACH = 'Andrea Lim';

const EMPTY_DRAFT = {
    name: '',
    questions: [''],
    thinkTime: '15 seconds',
    answerTime: '1:00 per question',
    attempts: 'Up to 3',
    slots: '12',
    due: '',
    waitlist: WAITLIST[0],
};

const SAMPLE_DRAFTS = {
    'impromptu-monday': {
        name: 'Impromptu Monday',
        questions: [
            'What would you tell your first-year self?',
            'What is one lesson life taught you the hard way?',
            'What does a meaningful life look like to you right now?',
        ],
        thinkTime: '15 seconds',
        answerTime: '1:00 per question',
        attempts: 'Up to 3',
        slots: '12',
        due: '2026-11-02T23:59',
        waitlist: WAITLIST[0],
    },
    'poetry-spoken-word': {
        name: 'Poetry & Spoken Word',
        questions: ['Perform an original piece about home.'],
        thinkTime: 'No think time',
        answerTime: '3:00 per question',
        attempts: 'Up to 2',
        slots: '15',
        due: '2026-11-13T23:59',
        waitlist: WAITLIST[0],
    },
};