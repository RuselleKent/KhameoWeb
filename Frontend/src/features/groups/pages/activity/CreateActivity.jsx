// "Create a group activity" wizard (/groups/:groupId/activities/new) and editing a scheduled activity
// (/groups/:groupId/activities/:activityId/setup). Saves with createActivity() / updateActivity() in
// activities.api.js. ?template=ID starts from a saved template.

import { useCallback, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import Panel from '../../components/Panel';
import {
    createActivity,
    fromActivity,
    fromSetup,
    getActivity,
    getActivitySetup,
    getActivityTemplate,
    updateActivity,
} from '../../activities.api';
import { createInitialActivity, criteriaTotal, factorTotal } from './activitySetup';
import BasicsStep from './steps/BasicsStep';
import ContentStep from './steps/ContentStep';
import CriteriaStep from './steps/CriteriaStep';
import DeliveryStep from './steps/DeliveryStep';
import ReviewStep from './steps/ReviewStep';
import ScheduleStep from './steps/ScheduleStep';

// `next` is the hint shown beside "Continue".
const STEPS = [
    { label: 'Basics', Step: BasicsStep, next: 'Set your evaluation criteria' },
    { label: 'Criteria', Step: CriteriaStep, next: 'Select delivery type' },
    { label: 'Delivery', Step: DeliveryStep, next: 'Prepare your presentation tools' },
    { label: 'Content', Step: ContentStep, next: 'Schedule and rules' },
    { label: 'Schedule & rules', Step: ScheduleStep, next: 'Review and publish' },
    { label: 'Review', Step: ReviewStep },
];

/** Loads the group's Units (and the activity or template to start from), then shows the wizard. */
export default function CreateActivity() {
    const { groupId, activityId } = useParams();
    const [searchParams] = useSearchParams();
    const templateId = searchParams.get('template');

    const load = useCallback(async () => {
        const setup = await getActivitySetup(groupId);
        if (activityId) return { setup, start: fromActivity(await getActivity(groupId, activityId)), editing: true };
        if (templateId) return { setup, start: fromSetup((await getActivityTemplate(groupId, templateId)).setup) };
        return { setup, start: createInitialActivity() };
    }, [groupId, activityId, templateId]);

    const { data, loading, error, reload } = useLoad(load);

    if (loading) {
        return <div role="status" aria-label="Loading" className="h-[420px] animate-pulse rounded-card bg-divider/60" />;
    }

    if (error) {
        const status = error.response?.status;
        return (
            <Panel className="mx-auto mt-16 max-w-[560px] text-center">
                <title>New activity · Khameo</title>
                <p className="text-sm font-semibold text-ink">
                    {status === 403
                        ? error.response?.data?.message ?? 'You can’t create activities in this group.'
                        : status === 404
                          ? 'This group or activity wasn’t found.'
                          : 'Couldn’t load the activity setup.'}
                </p>
                <div className="mt-4 flex justify-center gap-2">
                    <Button to={`/groups/${groupId}`} variant="secondary" size="sm">
                        Back to the group
                    </Button>
                    {!status && (
                        <Button size="sm" onClick={reload}>
                            Try again
                        </Button>
                    )}
                </div>
            </Panel>
        );
    }

    return (
        <Wizard
            key={activityId ?? templateId ?? 'new'}
            groupId={groupId}
            activityId={activityId}
            setup={data.setup}
            start={data.start}
            editing={Boolean(data.editing)}
        />
    );
}

/** Six steps: Basics, Criteria, Delivery, Content, Schedule & rules, Review. */
function Wizard({ groupId, activityId, setup, start, editing }) {
    const [activity, setActivity] = useState(start);
    const [stepIndex, setStepIndex] = useState(0);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [saved, setSaved] = useState(null);

    // The Units as the steps show them.
    const units = setup.units.map((unit) => ({
        id: unit.id,
        name: unit.name,
        memberCount: unit.member_count,
        coach: unit.coaches.join(', ') || null,
        coHost: unit.co_hosts.join(', ') || null,
    }));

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

    async function save() {
        setSaving(true);
        setSaveError('');
        try {
            const result = editing
                ? await updateActivity(groupId, activityId, activity)
                : await createActivity(groupId, activity);
            setSaved(result);
        } catch (error) {
            const fieldErrors = Object.values(getFieldErrors(error));
            setSaveError(
                error.response?.status === 409
                    ? 'This activity has already opened, so it can’t be edited anymore.'
                    : fieldErrors[0] ?? 'Couldn’t save the activity. Try again.',
            );
        } finally {
            setSaving(false);
        }
    }

    if (saved) {
        return (
            <FinishedNotice
                title={activity.title}
                state={saved.state}
                editing={editing}
                activitiesPath={activitiesPath}
                activityPath={`${activitiesPath}/${saved.id}`}
            />
        );
    }

    return (
        <section className="flex min-h-[calc(100dvh-4rem)] flex-col">
            <title>{editing ? 'Edit activity · Khameo' : 'New activity · Khameo'}</title>

            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-[32px] leading-tight text-ink">
                        {isReview ? 'Review' : editing ? 'Edit activity' : 'Create a group activity'}
                    </h1>
                    <p className="mt-1 text-sm font-semibold text-muted">
                        <Link to="/groups" className="hover:text-ink">
                            Groups
                        </Link>
                        {' · '}
                        <Link to={`/groups/${groupId}`} className="hover:text-ink">
                            {setup.group.name}
                        </Link>
                        {editing ? ' · Edit activity' : ' · New activity'}
                    </p>
                </div>
                <span className="rounded-lg bg-divider/70 px-3 py-1.5 text-sm font-semibold text-muted">
                    {setup.needs_approval
                        ? 'A Co-Host or the Primary Host approves it before it opens'
                        : `Saved when you ${editing ? 'save changes' : 'publish'}`}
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
                <Step
                    activity={activity}
                    change={change}
                    units={units}
                    groupId={groupId}
                    editing={editing}
                    saving={saving}
                    saveError={saveError}
                    needsApproval={Boolean(setup.needs_approval)}
                    canSaveTemplate={Boolean(setup.can_save_templates)}
                    onEdit={() => goTo(0)}
                    onFinish={save}
                />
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

/** Shown after the activity is saved. */
function FinishedNotice({ title, state, editing, activitiesPath, activityPath }) {
    const heading =
        state === 'pending'
            ? 'Sent for approval'
            : editing
              ? 'Changes saved'
              : state === 'scheduled'
                ? 'Release scheduled'
                : 'Activity published';
    const body =
        state === 'pending'
            ? 'A Co-Host or the Primary Host approves it, then it opens on its release date.'
            : state === 'scheduled'
              ? 'Members will see it when it opens.'
              : 'It’s open now. Members in its Units can start it.';

    return (
        <Panel className="mx-auto mt-16 max-w-[560px] text-center">
            <title>Activity saved · Khameo</title>
            <CircleCheck aria-hidden="true" className="mx-auto size-10 text-success" />
            <h1 className="mt-3 text-2xl text-ink">{heading}</h1>
            <p className="mt-2 text-sm text-muted">
                “{title}” is saved. {body}
            </p>
            <div className="mt-6 flex justify-center gap-2">
                <Button to={activityPath} variant="secondary" size="sm">
                    Open activity
                </Button>
                <Button to={activitiesPath} size="sm">
                    Back to activities
                </Button>
            </div>
        </Panel>
    );
}
