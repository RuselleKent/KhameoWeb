// One activity (/groups/:groupId/activities/:activityId) for a Member of a private group: what to do, how it's
// graded, and their own submission. From getActivity() in activities.api.js (the Member's version,
// docs/api-member-unit.md section 2). Recording takes happens in Khameo's recorder, run by the Brain service
// (docs/api-brain.md); once a take is submitted it shows here.

import { useCallback, useEffect } from 'react';
import { FileText, Mic } from 'lucide-react';
import { useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatEventTime } from '../../../../lib/formatDate';
import { cn } from '../../../../lib/utils';
import useLoad from '../../../settings/useLoad';
import { getActivity } from '../../activities.api';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { ACTIVITY_STATES } from '../../components/activityStates';

export default function UnitActivityDetail() {
    const { activityId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(() => getActivity(group.id, activityId), [group.id, activityId]);
    const { data, loading, error, reload } = useLoad(load);

    // Show "Activities / Solution pitch" in the breadcrumb while this page is open.
    useEffect(() => {
        setPageCrumb(`Activities / ${data?.title ?? 'Activity'}`);
        return () => setPageCrumb(null);
    }, [data?.title, setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="this activity">
            {data && <ActivityView groupId={group.id} activity={data} />}
        </PageState>
    );
}

/** Left: the activity and how it's graded. Right: your submission, or how to record it. */
function ActivityView({ groupId, activity }) {
    const state = ACTIVITY_STATES[activity.state];
    const { submission } = activity;

    const boxes = [
        { label: activity.state === 'scheduled' ? 'Opens' : 'Due', value: formatEventTime(activity.state === 'scheduled' ? activity.opens_at : activity.due_at) },
        { label: 'Time limit', value: `${activity.time_limit_minutes}:00` },
        { label: 'Attempts', value: `Up to ${activity.attempts}` },
        { label: 'Late submissions', value: 'Not accepted' },
    ];

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <div className="space-y-4">
                <Panel>
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl leading-tight text-ink">{activity.title}</h2>
                        <Pill tone={state.tone}>{state.label}</Pill>
                        <Pill>{activity.type}</Pill>
                        <Pill>{activity.unit.name}</Pill>
                    </div>
                    {activity.instructions && <p className="mt-2 text-sm text-ink">{activity.instructions}</p>}
                    <div className="mt-3 grid grid-cols-4 gap-2">
                        {boxes.map((box) => (
                            <div key={box.label} className="rounded-xl bg-canvas px-3 py-2">
                                <p className="text-xs text-muted">{box.label}</p>
                                <p className="text-sm font-semibold text-ink">{box.value}</p>
                            </div>
                        ))}
                    </div>

                    {activity.delivery_method === 'practice' && activity.questions.length > 0 && (
                        <div className="mt-3 rounded-xl border border-divider p-3">
                            <p className="text-xs font-semibold text-ink">
                                {activity.topic ? `Topic · ${activity.topic}` : 'Questions'}
                            </p>
                            <p className="mt-1 text-xs text-muted">
                                {activity.questions.length} {activity.questions.length === 1 ? 'question' : 'questions'}, shown one
                                at a time after a 3-second countdown.
                            </p>
                        </div>
                    )}
                </Panel>

                <Panel
                    title="How you’re graded"
                    subtitle="AI drafts the pillar scores. Your Coach submits the final grade. Custom criteria are graded by hand."
                >
                    <table className="mt-3 w-full text-sm">
                        <tbody>
                            {activity.criteria.map((item) => (
                                <tr key={item.id} className="border-t border-divider">
                                    <td className="w-40 py-3 font-semibold text-ink">{item.label}</td>
                                    <td className="w-20 py-3 font-semibold text-brand">{item.weight}%</td>
                                    <td className="py-3 text-xs text-muted">{item.description}</td>
                                    {submission?.scores && (
                                        <td className="w-14 py-3 text-right font-semibold text-ink tabular-nums">
                                            {submission.scores[item.id] ?? '—'}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Panel>
            </div>

            {submission ? <SubmittedPanel groupId={groupId} activity={activity} submission={submission} /> : <RecordPanel activity={activity} />}
        </div>
    );
}

/** Before submitting: the material, and how recording works. */
function RecordPanel({ activity }) {
    const material =
        activity.material_provider === 'host' && activity.material
            ? { name: activity.material.name, details: `${activity.material.slides ?? '?'} slides · from your host` }
            : activity.delivery_method === 'guided'
              ? { name: 'Your own slides or script', details: 'You add them when you start' }
              : null;

    return (
        <Panel
            title={activity.my_status === 'missed' ? 'Missed' : 'Record your take'}
            subtitle={`Record up to ${activity.attempts} ${activity.attempts === 1 ? 'take' : 'takes'}, then pick your best to submit.`}
        >
            {material && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-divider bg-canvas px-3 py-2.5">
                    <FileText aria-hidden="true" className="size-5 shrink-0 text-brand" />
                    <div>
                        <p className="text-sm font-semibold text-ink">{material.name}</p>
                        <p className="text-xs text-muted">{material.details}</p>
                    </div>
                </div>
            )}

            {activity.my_status === 'missed' ? (
                <p className="mt-3 rounded-xl bg-[#FBE4E2] px-3 py-2.5 text-xs text-danger">
                    This activity locked at the deadline without a submission from you. Late submissions aren’t accepted.
                </p>
            ) : activity.state === 'scheduled' ? (
                <p className="mt-3 rounded-xl bg-[#E6ECFA] px-3 py-2.5 text-xs text-[#3756A6]">
                    It opens {formatEventTime(activity.opens_at)}. You can record then.
                </p>
            ) : (
                <>
                    <div className="mt-3 flex items-center gap-3 rounded-xl bg-brand-soft px-3 py-2.5">
                        <Mic aria-hidden="true" className="size-5 shrink-0 text-brand" />
                        <p className="text-xs text-brand-dark">
                            You record inside this activity with Khameo’s recorder. Every take is saved; only the one you
                            submit is graded.
                        </p>
                    </div>
                    <Button size="sm" className="mt-3 w-full" disabled>
                        Recorder opens with Khameo’s AI service
                    </Button>
                </>
            )}
        </Panel>
    );
}

/** After submitting: where your submission is, and your score and feedback once published. */
function SubmittedPanel({ activity, submission }) {
    const published = submission.final_score !== null;
    const steps = [
        { title: `Submitted attempt ${submission.attempt}`, detail: formatEventTime(submission.submitted_at), done: true },
        { title: 'AI draft', detail: submission.ai_score !== null ? `${submission.ai_score} · not final` : 'Scoring…', done: submission.ai_score !== null },
        { title: 'Coach review', detail: published ? `Graded by ${submission.graded_by ?? 'your Coach'}` : activity.state === 'open' ? 'After the deadline' : 'In progress', done: published },
        { title: 'Final score and feedback', detail: published ? 'Published' : 'Shown here when results are published', done: published },
    ];

    return (
        <div className="space-y-4">
            <Panel title="Your submission">
                <ol className="mt-3 space-y-3">
                    {steps.map((step) => (
                        <li key={step.title} className="flex gap-3">
                            <span
                                aria-hidden="true"
                                className={cn('mt-1 size-3 shrink-0 rounded-full', step.done ? 'bg-brand' : 'border border-line bg-white')}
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
                <h2 className="font-sans text-sm font-semibold text-ink">{published ? 'Final score' : 'AI draft · not final'}</h2>
                <p className={cn('mt-2 font-display text-3xl tabular-nums', published ? 'text-brand-dark' : 'text-muted')}>
                    {published ? submission.final_score : (submission.ai_score ?? '—')}
                </p>
                {published && submission.feedback ? (
                    <p className="mt-3 rounded-xl bg-canvas p-3 text-sm text-ink">“{submission.feedback}”</p>
                ) : (
                    <p className="mt-2 text-xs text-muted">Your Coach may change this. AI feedback can contain mistakes.</p>
                )}
            </Panel>
        </div>
    );
}
