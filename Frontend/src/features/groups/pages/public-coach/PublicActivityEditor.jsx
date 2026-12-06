// Create or edit an activity in a public group, inside the group's tabs. New: /groups/:groupId/activities/compose.
// Edit: /groups/:groupId/activities/:activityId/edit. Used by the Coach, the Primary Host and Co-Hosts.
// Saves with savePublicActivity() in public.api.js (docs/api-public-groups.md section 2): "Save draft" keeps it
// to yourself; a Coach sends it for publishing (unless the group lets Coach Questions open right away);
// a Primary Host or Co-Host publishes it.

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, Lock, Plus, X } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { formatEventTime } from '../../../../lib/formatDate';
import { cn } from '../../../../lib/utils';
import { fromIso } from '../activity/activitySetup';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import { formatSeconds } from '../../components/timeAgo';
import { getPublicActivity, savePublicActivity } from '../../public.api';

const LIMITS = { title: 60, question: 150, questions: 3 };
const THINK_TIMES = [
    { value: 0, label: 'No think time' },
    { value: 10, label: '10 seconds' },
    { value: 15, label: '15 seconds' },
    { value: 30, label: '30 seconds' },
];
const ANSWER_TIMES = [30, 60, 120, 180, 300].map((value) => ({ value, label: `${formatSeconds(value)} per question` }));
const ATTEMPTS = [1, 2, 3].map((value) => ({ value, label: `Up to ${value}` }));

// Rules every activity in a public group follows (shown, not editable).
const FIXED_RULES = [
    'Question type only',
    'Audio only · no camera',
    'Overall coach feedback · text only',
    'Clap only',
    'No scores or grading',
    'Only members who join can see it',
    'Posted to the Feed when it closes',
];

const STEPS = ['Set up', 'Review and send'];

const fieldClass = 'h-11 w-full rounded-xl border border-divider bg-white px-3 text-sm text-ink outline-none focus:border-brand';

/** A blank activity: one question, 12 slots, due in a week at 11:59 PM. */
function emptyForm() {
    const due = new Date(Date.now() + 7 * 86400000);
    due.setHours(23, 59, 0, 0);
    const { date, time } = fromIso(due.toISOString());
    return {
        title: '',
        questions: [''],
        thinkSeconds: 15,
        answerSeconds: 60,
        attempts: 3,
        slotCount: 12,
        waitlistEnabled: true,
        due: `${date}T${time}`,
    };
}

/** A saved activity as the form's values. */
function toForm(activity) {
    const { date, time } = fromIso(activity.due_at);
    return {
        title: activity.title,
        questions: activity.questions.length ? activity.questions : [''],
        thinkSeconds: activity.think_seconds ?? 0,
        answerSeconds: activity.answer_seconds,
        attempts: activity.attempts,
        slotCount: activity.slot_count,
        waitlistEnabled: activity.waitlist_enabled,
        due: `${date}T${time}`,
    };
}

export default function PublicActivityEditor() {
    const { activityId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(
        () => (activityId ? getPublicActivity(group.id, activityId) : Promise.resolve(null)),
        [group.id, activityId],
    );
    const { data, loading, error, reload } = useLoad(load);

    // Breadcrumb: "Activities / New activity" or "Activities / Impromptu Monday / Edit".
    useEffect(() => {
        setPageCrumb(activityId ? `Activities / ${data?.title ?? 'Activity'} / Edit` : 'Activities / New activity');
        return () => setPageCrumb(null);
    }, [activityId, data?.title, setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="this activity">
            {(data || !activityId) && <Editor key={data?.id ?? 'new'} group={group} saved={data} />}
        </PageState>
    );
}

function Editor({ group, saved }) {
    const isCoach = group.role === 'publicCoach';
    const maxSlots = Math.max(1, Math.floor(group.memberCount / 2));
    const activitiesPath = `/groups/${group.id}/activities`;
    const [form, setForm] = useState(() => (saved ? toForm(saved) : { ...emptyForm(), slotCount: Math.min(12, maxSlots) }));
    const [step, setStep] = useState(1);
    const [touched, setTouched] = useState(false);
    const [saving, setSaving] = useState(null);
    const [serverErrors, setServerErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [done, setDone] = useState(null);

    if (saved && !saved.can_edit) {
        return (
            <Panel className="py-10 text-center">
                <p className="text-sm font-semibold text-ink">This activity can’t be edited anymore.</p>
                <p className="mt-1 text-sm text-muted">It’s already open, or someone else wrote it.</p>
                <Button to={activitiesPath} variant="secondary" size="sm" className="mt-4">
                    Back to activities
                </Button>
            </Panel>
        );
    }

    const questions = form.questions.map((question) => question.trim()).filter(Boolean);
    const errors = {
        title: !form.title.trim() ? 'Give the activity a name.' : '',
        questions: questions.length === 0 ? 'Add at least one question.' : '',
        slotCount: !Number.isInteger(form.slotCount) || form.slotCount < 1 || form.slotCount > maxSlots ? `Use 1 to ${maxSlots} slots.` : '',
        due: !form.due || new Date(form.due) <= new Date() ? 'Pick a due date in the future.' : '',
    };
    const isValid = Object.values(errors).every((message) => !message);

    function update(field, value) {
        setForm((values) => ({ ...values, [field]: value }));
    }

    async function save(send) {
        setSaving(send ? 'send' : 'draft');
        setServerErrors({});
        setFailure('');
        try {
            const result = await savePublicActivity(group.id, saved?.id, { ...form, questions, send });
            setDone(result.state);
        } catch (error) {
            const fields = getFieldErrors(error);
            setServerErrors(fields);
            setFailure(Object.keys(fields).length ? 'Check the highlighted fields.' : error.response?.data?.message ?? 'Couldn’t save. Try again.');
            if (Object.keys(fields).length) setStep(1);
        } finally {
            setSaving(null);
        }
    }

    const sendLabel = isCoach ? 'Send for publishing' : 'Publish';

    return (
        <div className="space-y-4">
            <Link to={activitiesPath} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark">
                <ChevronLeft aria-hidden="true" className="size-3.5" />
                All activities
            </Link>

            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">{saved ? 'Edit activity' : 'New activity'}</h2>
                <ol className="ml-auto flex gap-1 rounded-full bg-divider/70 p-1 text-xs">
                    {STEPS.map((label, index) => (
                        <li
                            key={label}
                            aria-current={step === index + 1 ? 'step' : undefined}
                            className={cn('rounded-full px-3 py-1', step === index + 1 ? 'bg-brand font-semibold text-white' : 'text-muted')}
                        >
                            {index + 1} {label}
                        </li>
                    ))}
                </ol>
            </div>

            {saved?.review_note && saved.approval === 'changes_requested' && (
                <Alert variant="warning" title="Sent back by a host">
                    “{saved.review_note}” Fix it, then send it again.
                </Alert>
            )}

            <div className="grid grid-cols-[1fr_260px] items-start gap-4">
                {done ? (
                    <Panel>
                        <Alert
                            variant="success"
                            title={done === 'pending' ? 'Sent for publishing' : done === 'draft' ? 'Draft saved' : 'Published'}
                        >
                            {done === 'pending'
                                ? 'The Primary Host or a Co-Host will review and publish it.'
                                : done === 'draft'
                                  ? 'Only you see it until you send it.'
                                  : `Members of ${group.name} can now join and take a slot.`}
                        </Alert>
                        <div className="mt-4 flex justify-end">
                            <Button to={activitiesPath} size="sm">
                                Back to activities
                            </Button>
                        </div>
                    </Panel>
                ) : step === 1 ? (
                    <Panel>
                        <Label text="Activity name" count={`${form.title.length} / ${LIMITS.title}`} />
                        <input
                            value={form.title}
                            maxLength={LIMITS.title}
                            onChange={(event) => update('title', event.target.value)}
                            aria-label="Activity name"
                            className={fieldClass}
                        />
                        <FieldError text={(touched && errors.title) || serverErrors.title} />

                        <Label
                            text="Questions"
                            count={`${form.questions.length} of ${LIMITS.questions} · ${LIMITS.question} characters each · shown one at a time`}
                            className="mt-5"
                        />
                        <ol className="space-y-2">
                            {form.questions.map((question, index) => (
                                <li key={index} className="flex items-center gap-2 rounded-xl border border-divider bg-white px-3">
                                    <span className="text-xs font-semibold text-muted">{index + 1}</span>
                                    <input
                                        value={question}
                                        maxLength={LIMITS.question}
                                        placeholder="Write a question"
                                        aria-label={`Question ${index + 1}`}
                                        onChange={(event) =>
                                            update('questions', form.questions.map((item, i) => (i === index ? event.target.value : item)))
                                        }
                                        className="h-11 flex-1 bg-transparent text-sm text-ink outline-none"
                                    />
                                    <span className="text-[11px] text-muted tabular-nums">
                                        {question.length}/{LIMITS.question}
                                    </span>
                                    {form.questions.length > 1 && (
                                        <button
                                            type="button"
                                            aria-label={`Remove question ${index + 1}`}
                                            onClick={() => update('questions', form.questions.filter((_, i) => i !== index))}
                                            className="text-muted hover:text-danger"
                                        >
                                            <X aria-hidden="true" className="size-4" />
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ol>
                        {form.questions.length < LIMITS.questions && (
                            <button
                                type="button"
                                onClick={() => update('questions', [...form.questions, ''])}
                                className="mt-2 inline-flex h-8 items-center gap-1 rounded-lg bg-brand-soft px-3 text-xs font-semibold text-brand"
                            >
                                <Plus aria-hidden="true" className="size-3.5" />
                                Add question
                            </button>
                        )}
                        <FieldError text={(touched && errors.questions) || serverErrors.questions || serverErrors['questions.0']} />

                        <div className="mt-5 grid grid-cols-3 gap-3">
                            <SelectField label="Think time" value={form.thinkSeconds} options={THINK_TIMES} onChange={(value) => update('thinkSeconds', value)} />
                            <SelectField label="Answer time" value={form.answerSeconds} options={ANSWER_TIMES} onChange={(value) => update('answerSeconds', value)} />
                            <SelectField label="Attempts" value={form.attempts} options={ATTEMPTS} hint="Members submit one." onChange={(value) => update('attempts', value)} />
                        </div>

                        <div className="mt-5 grid grid-cols-3 gap-3">
                            <div>
                                <Label text="Slots" />
                                <input
                                    type="number"
                                    min={1}
                                    max={maxSlots}
                                    value={form.slotCount}
                                    onChange={(event) => update('slotCount', Number(event.target.value))}
                                    aria-label="Slots"
                                    aria-invalid={Boolean(errors.slotCount)}
                                    className={cn(fieldClass, 'aria-invalid:border-danger')}
                                />
                                <p className="mt-1 text-xs text-muted">
                                    Max {maxSlots} · 50% of the group’s {group.memberCount} members
                                </p>
                                <FieldError text={errors.slotCount || serverErrors.slot_count} />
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
                                <FieldError text={(touched && errors.due) || serverErrors.due_at} />
                            </div>
                            <SelectField
                                label="Waitlist"
                                value={form.waitlistEnabled ? 1 : 0}
                                options={[
                                    { value: 1, label: 'On · first in line gets freed slots' },
                                    { value: 0, label: 'Off' },
                                ]}
                                onChange={(value) => update('waitlistEnabled', value === 1)}
                            />
                        </div>

                        {failure && <p className="mt-4 text-xs text-danger">{failure}</p>}

                        <div className="mt-6 flex items-center gap-2">
                            <Button to={activitiesPath} variant="neutral" size="sm">
                                Cancel
                            </Button>
                            <Button
                                variant="neutral"
                                size="sm"
                                className="ml-auto"
                                disabled={!form.title.trim() || Boolean(saving)}
                                loading={saving === 'draft'}
                                loadingText="Saving…"
                                onClick={() => save(false)}
                            >
                                Save draft
                            </Button>
                            <Button
                                size="sm"
                                onClick={() => {
                                    setTouched(true);
                                    if (isValid) setStep(2);
                                }}
                            >
                                Continue to review
                            </Button>
                        </div>
                    </Panel>
                ) : (
                    <Panel title={form.title}>
                        <dl className="mt-3">
                            {[
                                ['Questions', questions.map((question, index) => `${index + 1}. ${question}`)],
                                ['Think time', THINK_TIMES.find((item) => item.value === form.thinkSeconds)?.label],
                                ['Answer time', `${formatSeconds(form.answerSeconds)} per question`],
                                ['Attempts', `Up to ${form.attempts}`],
                                ['Slots', `${form.slotCount} · waitlist ${form.waitlistEnabled ? 'on' : 'off'}`],
                                ['Due', formatEventTime(new Date(form.due).toISOString())],
                            ].map(([label, value]) => (
                                <div key={label} className="grid grid-cols-[120px_1fr] gap-4 border-t border-divider py-3">
                                    <dt className="text-sm text-muted">{label}</dt>
                                    <dd className="text-sm text-ink">
                                        {Array.isArray(value)
                                            ? value.map((line) => (
                                                  <span key={line} className="block">
                                                      {line}
                                                  </span>
                                              ))
                                            : value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        {failure && <p className="mt-3 text-xs text-danger">{failure}</p>}
                        <div className="mt-4 flex items-center gap-2">
                            <Button variant="neutral" size="sm" onClick={() => setStep(1)}>
                                Back to edit
                            </Button>
                            <Button size="sm" className="ml-auto" loading={saving === 'send'} loadingText="Sending…" onClick={() => save(true)}>
                                {sendLabel}
                            </Button>
                        </div>
                    </Panel>
                )}

                <aside className="space-y-4">
                    <section className="rounded-card border border-divider bg-canvas p-4">
                        <h3 className="text-sm font-semibold text-ink">Fixed for public groups</h3>
                        <p className="mt-1 text-xs text-muted">These apply to every activity in {group.name} and can’t be changed here.</p>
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
                            Each activity owns its slots. Members join the activity to take one. Unused slots can be released
                            to the waitlist before the deadline.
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

/** A labelled dropdown of { value, label } options (numbers). */
function SelectField({ label, value, options, hint, onChange }) {
    return (
        <label className="block">
            <span className="mb-2 block text-xs font-semibold text-ink">{label}</span>
            <select value={value} onChange={(event) => onChange(Number(event.target.value))} className={fieldClass}>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
        </label>
    );
}

function FieldError({ text }) {
    return text ? <p className="mt-1 text-xs text-danger">{text}</p> : null;
}
