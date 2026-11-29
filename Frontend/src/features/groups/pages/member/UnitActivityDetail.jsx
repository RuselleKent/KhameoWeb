// FRONTEND ONLY: one activity, as a Member of a private group sees it (/groups/:groupId/activities/:activityId).
// Sample data is at the bottom. No recording yet: "Start attempt" only adds a saved attempt to this screen.
// An activity you already submitted shows its progress instead (SubmittedView).

import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

/** Finds the activity, or explains that only the sample one has data. */
export default function UnitActivityDetail() {
    const { groupId, activityId } = useParams();
    const { setPageCrumb } = useOutletContext();
    const activity = SAMPLE_ACTIVITIES[activityId];

    // Show "Activities / Solution pitch" in the breadcrumb while this page is open.
    useEffect(() => {
        setPageCrumb(`Activities / ${activity?.title ?? 'Activity'}`);
        return () => setPageCrumb(null);
    }, [activity, setPageCrumb]);

    if (!activity) {
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm text-muted">
                    This activity’s page isn’t built yet. Only Solution pitch and Persuasive outline have sample data.
                </p>
                <Button to={`/groups/${groupId}/activities`} variant="secondary" size="sm" className="mt-4">
                    Back to Activities
                </Button>
            </Panel>
        );
    }

    if (activity.submission) {
        return <SubmittedView activity={activity} overviewTo={`/groups/${groupId}`} />;
    }
    return <ActivityView key={activityId} activity={activity} />;
}

/** After you submit: where your submission is (steps), and the AI's draft score until the Coach grades it. */
function SubmittedView({ activity, overviewTo }) {
    const { submission } = activity;

    return (
        <div className="space-y-4">
            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">{submission.notice}</p>

            <div className="grid grid-cols-[1fr_340px] items-start gap-4">
                <Panel title="Progress">
                    <ol className="mt-3 space-y-3">
                        {submission.steps.map((step) => (
                            <li key={step.title} className="flex gap-3">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'mt-1 size-3 shrink-0 rounded-full',
                                        step.done ? 'bg-brand' : 'border border-line bg-white',
                                    )}
                                />
                                <div>
                                    <p className={cn('text-sm font-semibold', step.done ? 'text-ink' : 'text-muted')}>
                                        {step.title}
                                        <span className="sr-only">{step.done ? ' (done)' : ' (not yet)'}</span>
                                    </p>
                                    <p className="text-xs text-muted">{step.detail}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </Panel>

                <Panel>
                    <h2 className="font-sans text-sm font-semibold text-ink">AI draft · not final</h2>
                    <p className="mt-2 font-display text-3xl text-muted tabular-nums">{submission.aiDraft}</p>
                    <p className="mt-2 text-xs text-muted">
                        Your Coach may change this. AI feedback can contain mistakes.
                    </p>
                    <Button to={overviewTo} variant="neutral" size="sm" className="mt-3 w-full">
                        Back to overview
                    </Button>
                </Panel>
            </div>
        </div>
    );
}

/** Left: the activity and how it's graded. Right: record attempts and submit your best one. */
function ActivityView({ activity }) {
    // FRONTEND ONLY: attempts live on this screen only.
    const [attempts, setAttempts] = useState([]);
    const [chosen, setChosen] = useState(null);
    const [confirmSubmit, setConfirmSubmit] = useState(false);
    const [submitted, setSubmitted] = useState(null);

    const canRecordMore = attempts.length < activity.maxAttempts && !submitted;
    let submitLabel = 'Choose attempt to submit';
    if (submitted) submitLabel = `Attempt ${submitted} submitted`;
    else if (chosen) submitLabel = `Submit attempt ${chosen}`;

    // FRONTEND ONLY: the recording screen isn't built yet, so this just saves a sample attempt.
    function startAttempt() {
        const number = attempts.length + 1;
        setAttempts((items) => [...items, { number, length: SAMPLE_LENGTHS[number - 1] }]);
        setChosen(number);
    }

    function submit() {
        setSubmitted(chosen);
        setConfirmSubmit(false);
    }

    const boxes = [
        { label: 'Due', value: activity.due },
        { label: 'Time limit', value: activity.timeLimit },
        { label: 'Attempts', value: `${attempts.length} of ${activity.maxAttempts} used` },
        { label: 'Late submissions', value: activity.late },
    ];

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <div className="space-y-4">
                <Panel>
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl leading-tight text-ink">{activity.title}</h2>
                        <Pill tone="success">{activity.type}</Pill>
                        <Pill>{activity.unit}</Pill>
                    </div>
                    <p className="mt-2 text-sm text-ink">{activity.instructions}</p>

                    <div className="mt-3 grid grid-cols-4 gap-2">
                        {boxes.map((box) => (
                            <div key={box.label} className="rounded-xl bg-canvas px-3 py-2">
                                <p className="text-xs text-muted">{box.label}</p>
                                <p className="text-sm font-semibold text-ink">{box.value}</p>
                            </div>
                        ))}
                    </div>
                </Panel>

                <Panel
                    title="How you’re graded"
                    subtitle="AI drafts the pillar scores. Your Coach submits the final grade. Custom criteria are graded by hand."
                >
                    <table className="mt-3 w-full text-sm">
                        <tbody>
                            {activity.criteria.map((item) => (
                                <tr key={item.label} className="border-t border-divider">
                                    <td className="w-36 py-3 font-semibold text-ink">{item.label}</td>
                                    <td className="w-20 py-3 font-semibold text-brand">{item.weight}%</td>
                                    <td className="py-3 text-muted">{item.description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>
            </div>

            <Panel
                title="Start an attempt"
                subtitle={`Record up to ${activity.maxAttempts} attempts, then pick your best to submit.`}
            >
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-divider bg-canvas px-3 py-2.5">
                    <FileText aria-hidden="true" className="size-5 shrink-0 text-brand" />
                    <div>
                        <p className="text-sm font-semibold text-ink">{activity.deck.name}</p>
                        <p className="text-xs text-muted">{activity.deck.details}</p>
                    </div>
                </div>

                {attempts.length > 0 && (
                    <div role="radiogroup" aria-label="Your attempts" className="mt-3 space-y-2">
                        {attempts.map((attempt) => (
                            <button
                                key={attempt.number}
                                type="button"
                                role="radio"
                                aria-checked={chosen === attempt.number}
                                disabled={Boolean(submitted)}
                                onClick={() => setChosen(attempt.number)}
                                className={cn(
                                    'flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm',
                                    chosen === attempt.number ? 'border-brand bg-brand-soft' : 'border-divider bg-white',
                                )}
                            >
                                <span className="font-semibold text-ink">Attempt {attempt.number}</span>
                                <span className="text-xs text-muted">
                                    {submitted === attempt.number ? 'Submitted' : `${attempt.length} · saved`}
                                </span>
                            </button>
                        ))}
                    </div>
                )}

                <Button size="sm" className="mt-3 w-full" disabled={!canRecordMore} onClick={startAttempt}>
                    {attempts.length < activity.maxAttempts ? `Start attempt ${attempts.length + 1}` : 'No attempts left'}
                </Button>
                <p className="mt-2 text-xs text-muted">
                    You record inside this activity, not in Solo Practice. Every attempt is saved here.
                </p>
                <Button
                    variant="neutral"
                    size="sm"
                    className="mt-3 w-full"
                    disabled={!chosen || Boolean(submitted)}
                    onClick={() => setConfirmSubmit(true)}
                >
                    {submitLabel}
                </Button>
            </Panel>

            <ConfirmDialog
                open={confirmSubmit}
                title={`Submit attempt ${chosen}?`}
                confirmLabel="Submit"
                variant="primary"
                onConfirm={submit}
                onCancel={() => setConfirmSubmit(false)}
            >
                Your Coach sees only this attempt, never your other ones. You can’t change it after you submit.
            </ConfirmDialog>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// ---------------------------------------------------------------------------

// Fake lengths for attempts 1, 2 and 3.
const SAMPLE_LENGTHS = ['4:48', '4:31', '4:55'];

const SAMPLE_ACTIVITIES = {
    'solution-pitch': {
        title: 'Solution pitch',
        type: 'Guided · Visual',
        unit: 'BSIT 4-A',
        instructions: 'Pitch a solution to a real problem in 5 minutes with your slides. End with a clear ask.',
        due: 'Wed, Oct 28 · 11:59 PM',
        timeLimit: '5:00',
        maxAttempts: 3,
        late: 'Not accepted · locks at the deadline',
        deck: { name: 'TindaTrack_pitch.pdf', details: '9 slides · uploaded Oct 24' },
        criteria: [
            { label: 'Content', weight: 30, description: 'Clear problem, specific evidence' },
            { label: 'Delivery', weight: 20, description: 'Pace, fillers, volume, pauses' },
            { label: 'Structure', weight: 25, description: 'Logical order, strong close' },
            { label: 'Engagement', weight: 15, description: 'Story, eye contact with slides' },
            { label: 'Custom', weight: 10, description: 'Follows the ACLC pitch format · graded by your Coach, no AI' },
        ],
    },
    // Already submitted, so the page shows `submission` (SubmittedView) instead of the attempt recorder.
    'persuasive-outline': {
        title: 'Persuasive outline',
        submission: {
            notice: 'Submitted Oct 25, 9:12 PM. The activity locks Oct 28, 11:59 PM, then Coach Rina grades it.',
            aiDraft: 78,
            steps: [
                { title: 'Recorded 3 attempts', detail: 'Oct 24 – 25', done: true },
                { title: 'Submitted attempt 2', detail: 'AI draft 78 · Oct 25, 9:12 PM', done: true },
                { title: 'Coach review', detail: 'Pending · usually within 3 days' },
                { title: 'Final score and feedback', detail: 'Shown here when results are published' },
            ],
        },
    },
};