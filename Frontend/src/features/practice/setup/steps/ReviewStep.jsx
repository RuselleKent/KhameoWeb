// FRONTEND ONLY: no backend yet (the flow's createSession answers from a mock; see setupFlow.js).
// Setup step 5 (…/new/setup/review) in Solo Practice and Real Time Rehearsal: check the setup, then start now
// (→ microphone test) or schedule it for later.

import { useState } from 'react';
import { CalendarDays, CircleCheck, Clock } from 'lucide-react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../../groups/components/Panel';
import { formatLongDate, formatTime } from '../../../home/dates';
import SetupFooter from '../../../rehearsal/setup/SetupFooter';
import {
    clearDraft,
    criteriaLabel,
    deliveryLabel,
    durationLabel,
    firstProblemStep,
    REMIND_OPTIONS,
    selectedAudiences,
    selectedRole,
    stepProblem,
    stepUrl,
    toPayload,
} from '../setupDraft';

export default function ReviewStep() {
    const { draft, flow } = useOutletContext();
    const navigate = useNavigate();
    const [when, setWhen] = useState('now');
    const [schedule, setSchedule] = useState(defaultSchedule);
    const [sending, setSending] = useState(false);
    const [failed, setFailed] = useState(false);
    const [scheduled, setScheduled] = useState(null);

    const brokenStep = firstProblemStep(draft);
    const scheduleProblem = when === 'later' ? scheduleError(schedule) : null;

    async function send(laterSchedule) {
        setSending(true);
        setFailed(false);
        try {
            const session = await flow.createSession(toPayload(draft, laterSchedule), draft);
            if (laterSchedule) {
                clearDraft(flow.draftKey);
                setScheduled(session);
            } else {
                // The draft stays until recording starts, so "Back to review" still works.
                navigate(flow.micCheckUrl(session.id));
            }
        } catch {
            setFailed(true);
        } finally {
            setSending(false);
        }
    }

    if (scheduled) {
        return (
            <Panel className="mx-auto mt-10 max-w-[520px] text-center">
                <CircleCheck aria-hidden="true" className="mx-auto size-10 text-success" />
                <h2 className="mt-3 text-xl text-ink">Session scheduled</h2>
                <p className="mt-2 text-sm text-muted">
                    “{scheduled.title}” is set for {formatLongDate(scheduled.starts_at)} at{' '}
                    {formatTime(scheduled.starts_at)}. We’ll remind you {schedule.remind.join(', ')}.
                </p>
                <Button to={flow.homeUrl} size="sm" className="mt-5">
                    Back to {flow.name}
                </Button>
            </Panel>
        );
    }

    const rows = [
        ['Title', draft.title || '—'],
        ['Estimated duration', durationLabel(draft)],
        ['Role', selectedRole(draft)?.name ?? '—'],
        ['Target audience', audienceText(draft)],
        ['Criteria', criteriaLabel(draft)],
        ['Delivery', deliveryLabel(draft)],
    ];

    return (
        <>
            {brokenStep >= 0 && (
                <Alert
                    variant="warning"
                    title="Your setup isn’t finished"
                    className="mb-4"
                    actions={
                        <Link to={stepUrl(brokenStep, flow.setupUrl)} className="font-semibold text-brand hover:underline">
                            Go to step {brokenStep + 1}
                        </Link>
                    }
                >
                    {stepProblem(brokenStep, draft)}
                </Alert>
            )}
            {failed && (
                <Alert variant="error" className="mb-4">
                    Couldn’t save your session. Try again.
                </Alert>
            )}

            <div className="grid grid-cols-2 items-start gap-4">
                <Panel title="Your session">
                    <dl className="mt-3 divide-y divide-divider border-t border-divider">
                        {rows.map(([label, value]) => (
                            <div key={label} className="flex justify-between gap-4 py-3 text-xs">
                                <dt className="text-muted">{label}</dt>
                                <dd className="text-right font-semibold text-ink">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    <Button to={stepUrl(0, flow.setupUrl)} variant="secondary" size="sm" className="mt-3">
                        Edit setup
                    </Button>
                </Panel>

                <Panel title="Do it now or schedule for later?">
                    <div role="radiogroup" aria-label="When" className="mt-3 space-y-2">
                        <WhenOption
                            selected={when === 'now'}
                            onSelect={() => setWhen('now')}
                            title="Do it now"
                            description="Go straight to your microphone check."
                        />
                        <WhenOption
                            selected={when === 'later'}
                            onSelect={() => setWhen('later')}
                            title="Schedule for later"
                            description="Pick a date and time. We’ll remind you before it starts."
                        />
                    </div>

                    {when === 'later' && (
                        <ScheduleForm
                            schedule={schedule}
                            onChange={(update) => setSchedule((current) => ({ ...current, ...update }))}
                            problem={scheduleProblem}
                            disabled={brokenStep >= 0 || sending}
                            sending={sending}
                            onSubmit={() => send(toSchedule(schedule))}
                        />
                    )}
                </Panel>
            </div>

            {/* Pushes the footer to the bottom of the screen. */}
            <div className="flex-1" />
            <SetupFooter
                back={stepUrl(3, flow.setupUrl)}
                cancelTo={flow.homeUrl}
                hint="Next: Test your microphone"
            >
                {when === 'now' && (
                    <Button
                        size="sm"
                        disabled={brokenStep >= 0}
                        loading={sending}
                        loadingText="Starting…"
                        onClick={() => send(null)}
                    >
                        Start now
                    </Button>
                )}
            </SetupFooter>
        </>
    );
}

function WhenOption({ selected, onSelect, title, description }) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={onSelect}
            className={cn(
                'block w-full rounded-xl border px-4 py-3 text-left transition-colors',
                selected ? 'border-brand-dark bg-brand-soft' : 'border-line bg-white hover:bg-canvas',
            )}
        >
            <span className="block text-sm font-semibold text-ink">{title}</span>
            <span className="block text-xs text-muted">{description}</span>
        </button>
    );
}

/** Time, date, reminders and the "Schedule session" button. */
function ScheduleForm({ schedule, onChange, problem, disabled, sending, onSubmit }) {
    function toggleRemind(option) {
        const remind = schedule.remind.includes(option)
            ? schedule.remind.filter((item) => item !== option)
            : [...schedule.remind, option];
        onChange({ remind });
    }

    const inputClass =
        'h-10 rounded-xl border border-field bg-white px-3 text-sm text-ink outline-none focus:border-brand';

    return (
        <div className="mt-4">
            <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-muted">
                    <Clock aria-hidden="true" className="size-5 text-ink" />
                    Time
                    <input
                        type="time"
                        value={schedule.time}
                        onChange={(event) => onChange({ time: event.target.value })}
                        className={inputClass}
                    />
                </label>
                <label className="flex items-center gap-2 text-xs text-muted">
                    <CalendarDays aria-hidden="true" className="size-5 text-ink" />
                    Date
                    <input
                        type="date"
                        value={schedule.date}
                        min={toDateInput(new Date())}
                        onChange={(event) => onChange({ date: event.target.value })}
                        className={inputClass}
                    />
                </label>
            </div>

            <p className="mt-4 text-sm font-semibold text-ink">Remind me</p>
            <div className="mt-2 flex flex-wrap gap-2">
                {REMIND_OPTIONS.map((option) => {
                    const on = schedule.remind.includes(option);
                    return (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleRemind(option)}
                            className={cn(
                                'h-9 rounded-full border px-4 text-xs font-semibold transition-colors',
                                on ? 'border-brand-dark bg-brand-dark text-white' : 'border-line bg-white text-ink',
                            )}
                        >
                            {option}
                        </button>
                    );
                })}
            </div>

            {problem && <p className="mt-3 text-xs text-danger">{problem}</p>}
            <Button
                size="sm"
                className="mt-4 w-full"
                disabled={disabled || Boolean(problem)}
                loading={sending}
                loadingText="Scheduling…"
                onClick={onSubmit}
            >
                Schedule session
            </Button>
        </div>
    );
}

/** "Thesis defense panel" or "Thesis defense panel +5 more". */
function audienceText(draft) {
    const audiences = selectedAudiences(draft);
    if (audiences.length === 0) return '—';
    const more = audiences.length - 1;
    return more > 0 ? `${audiences[0].name} +${more} more` : audiences[0].name;
}

function toDateInput(date) {
    const pad = (number) => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Tomorrow at 4:00 PM, reminded an hour before. */
function defaultSchedule() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { date: toDateInput(tomorrow), time: '16:00', remind: ['1 hour before'] };
}

function scheduleError(schedule) {
    if (!schedule.date || !schedule.time) return 'Pick a date and time.';
    if (new Date(`${schedule.date}T${schedule.time}`) <= new Date()) return 'Pick a time that hasn’t passed yet.';
    if (schedule.remind.length === 0) return 'Pick at least one reminder.';
    return null;
}

function toSchedule(schedule) {
    return { starts_at: new Date(`${schedule.date}T${schedule.time}`).toISOString(), remind: schedule.remind };
}