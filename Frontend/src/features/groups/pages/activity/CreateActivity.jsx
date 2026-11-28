// FRONTEND ONLY: "Create a group activity" wizard (/groups/:groupId/activities/new).
// Every step works on this screen, but nothing is saved to the backend yet.
// Starting values come from ./activitySetup.js.

import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import Panel from '../../components/Panel';
import { createInitialActivity, criteriaTotal, factorTotal } from './activitySetup';
import BasicsStep from './steps/BasicsStep';
import ContentStep from './steps/ContentStep';
import CriteriaStep from './steps/CriteriaStep';
import DeliveryStep from './steps/DeliveryStep';
import ReviewStep from './steps/ReviewStep';
import ScheduleStep from './steps/ScheduleStep';

// FRONTEND ONLY: replace with the group's name from the backend.
const GROUP_NAME = 'ACLC Speech Center';

// `next` is the hint shown beside "Continue".
const STEPS = [
    { label: 'Basics', Step: BasicsStep, next: 'Set your evaluation criteria' },
    { label: 'Criteria', Step: CriteriaStep, next: 'Select delivery type' },
    { label: 'Delivery', Step: DeliveryStep, next: 'Prepare your presentation tools' },
    { label: 'Content', Step: ContentStep, next: 'Schedule and rules' },
    { label: 'Schedule & rules', Step: ScheduleStep, next: 'Review and publish' },
    { label: 'Review', Step: ReviewStep },
];

/** Six steps: Basics, Criteria, Delivery, Content, Schedule & rules, Review. */
export default function CreateActivity() {
    const { groupId } = useParams();
    const [activity, setActivity] = useState(createInitialActivity);
    const [stepIndex, setStepIndex] = useState(0);
    const [finished, setFinished] = useState(false);

    const activitiesPath = `/groups/${groupId}/activities`;
    const { Step, next } = STEPS[stepIndex];
    const isReview = stepIndex === STEPS.length - 1;
    const problem = stepProblem(stepIndex, activity);

    /** Merge changes into the activity, e.g. change({ title: 'New title' }). */
    function change(update) {
        setActivity((current) => ({ ...current, ...update }));
    }

    function goTo(index) {
        setStepIndex(index);
        window.scrollTo({ top: 0 });
    }

    if (finished) {
        return (
            <FinishedNotice
                activity={activity}
                activitiesPath={activitiesPath}
                onCreateAnother={() => {
                    setActivity(createInitialActivity());
                    setFinished(false);
                    goTo(0);
                }}
            />
        );
    }

    return (
        <section className="flex min-h-[calc(100dvh-4rem)] flex-col">
            <title>New activity · Khameo</title>

            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">{isReview ? 'Review' : 'Create a group activity'}</h1>
                    <p className="mt-1 text-sm font-semibold text-muted">
                        {isReview ? (
                            'Step 6 of 6 · New group activity'
                        ) : (
                            <>
                                <Link to="/groups" className="hover:text-ink">
                                    Groups
                                </Link>
                                {' · '}
                                <Link to={`/groups/${groupId}`} className="hover:text-ink">
                                    {GROUP_NAME}
                                </Link>
                                {' · New activity'}
                            </>
                        )}
                    </p>
                </div>
                {/* FRONTEND ONLY: the draft is kept on this screen only. */}
                <span className="rounded-lg bg-divider/70 px-3 py-1.5 text-sm font-semibold text-muted">
                    Draft on this screen
                </span>
            </div>

         

            <ol className="mt-6 grid grid-cols-6 gap-3">
                {STEPS.map((item, index) => (
                    <li key={item.label}>
                        <button
                            type="button"
                            disabled={index > stepIndex}
                            onClick={() => goTo(index)}
                            aria-current={index === stepIndex ? 'step' : undefined}
                            className="w-full text-left disabled:cursor-default"
                        >
                            <span
                                className={cn(
                                    'block h-[3px] rounded-full',
                                    index === stepIndex ? 'bg-accent' : index < stepIndex ? 'bg-brand/40' : 'bg-divider',
                                )}
                            />
                            <span
                                className={cn(
                                    'mt-2 block text-xs',
                                    index === stepIndex ? 'font-semibold text-ink' : 'text-muted',
                                )}
                            >
                                {index + 1}. {item.label}
                            </span>
                        </button>
                    </li>
                ))}
            </ol>

            <div className="mt-4 flex-1">
                <Step activity={activity} change={change} onEdit={() => goTo(0)} onFinish={() => setFinished(true)} />
            </div>

            {!isReview && (
                <footer className="sticky bottom-0 -mx-14 -mb-8 mt-8 flex items-center gap-4 border-t border-divider bg-canvas px-14 py-4">
                    {stepIndex > 0 && (
                        <Button variant="secondary" size="sm" onClick={() => goTo(stepIndex - 1)}>
                            Back
                        </Button>
                    )}
                    <Link to={activitiesPath} className="text-sm font-semibold text-brand hover:underline">
                        Cancel
                    </Link>

                    <span className="ml-auto text-xs text-muted">{problem ?? `Next: ${next}`}</span>
                    <Button size="sm" disabled={Boolean(problem)} onClick={() => goTo(stepIndex + 1)}>
                        Continue
                    </Button>
                </footer>
            )}
        </section>
    );
}

/** Why "Continue" is blocked on this step, or null when it's fine. */
function stepProblem(stepIndex, activity) {
    if (stepIndex === 0) {
        if (!activity.title.trim()) return 'Add an activity title to continue.';
        if (!activity.unitIds.length) return 'Pick at least one Unit to continue.';
    }
    if (stepIndex === 1) {
        if (criteriaTotal(activity.pillars, activity.custom) !== 100) return 'Criteria must add up to 100%.';
        const uneven = activity.pillars.find((pillar) => factorTotal(pillar) !== 100);
        if (uneven) return `${uneven.name} factors must add up to 100%.`;
    }
    if (stepIndex === 3 && activity.delivery.method === 'guided' && activity.content.provider === 'host') {
        if (!activity.content.file) return 'Upload the activity material to continue.';
    }
    if (stepIndex === 3 && activity.delivery.method === 'practice' && !activity.content.questions.length) {
        return 'Add at least one question to continue.';
    }
    return null;
}

/** Shown after "Publish now" / "Schedule release". */
function FinishedNotice({ activity, activitiesPath, onCreateAnother }) {
    const scheduled = activity.schedule.release === 'scheduled';

    return (
        <Panel className="mx-auto mt-16 max-w-[560px] text-center">
            <title>Activity ready · Khameo</title>
            <CircleCheck aria-hidden="true" className="mx-auto size-10 text-success" />
            <h1 className="mt-3 text-2xl text-ink">{scheduled ? 'Release scheduled' : 'Activity published'}</h1>
            <p className="mt-2 text-sm text-muted">
                “{activity.title}” is ready. This is a UI preview, so nothing was saved or sent to members.
            </p>
            <div className="mt-6 flex justify-center gap-2">
                <Button variant="secondary" size="sm" onClick={onCreateAnother}>
                    Create another
                </Button>
                <Button to={activitiesPath} size="sm">
                    Back to activities
                </Button>
            </div>
        </Panel>
    );
}