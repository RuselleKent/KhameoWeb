// One activity for the staff of a private group (/groups/:groupId/activities/:activityId): its setup, each
// Unit's members and submissions, and the actions this person may take (`can` from getActivity() in
// activities.api.js, docs/api-activities.md sections 5–6). The Primary Host closes, cancels and publishes;
// a Host approves or sends back a Coach's activity; graders open a submission to grade it.

import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';
import { getFieldErrors } from '../../../../lib/apiErrors';
import { formatEventTime } from '../../../../lib/formatDate';
import useLoad from '../../../settings/useLoad';
import {
    approveActivity,
    cancelActivity,
    closeActivity,
    getActivity,
    publishUnitResults,
    requestActivityChanges,
} from '../../activities.api';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { ACTIVITY_STATES, activityDateLine } from '../../components/activityStates';

export default function HostActivityDetail() {
    const { activityId } = useParams();
    const { group, setPageCrumb } = useOutletContext();

    const load = useCallback(() => getActivity(group.id, activityId), [group.id, activityId]);
    const { data: activity, loading, error, reload } = useLoad(load);

    useEffect(() => {
        setPageCrumb(`Activities / ${activity?.title ?? 'Activity'}`);
        return () => setPageCrumb(null);
    }, [activity?.title, setPageCrumb]);

    if (loading) {
        return <div role="status" aria-label="Loading" className="h-[420px] animate-pulse rounded-card bg-divider/60" />;
    }

    if (error) {
        const missing = error.response?.status === 404;
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm font-semibold text-ink">{missing ? 'Activity not found' : 'Couldn’t load this activity.'}</p>
                <div className="mt-4 flex justify-center gap-2">
                    <Button to=".." relative="path" variant="secondary" size="sm">
                        Back to activities
                    </Button>
                    {!missing && (
                        <Button size="sm" onClick={reload}>
                            Try again
                        </Button>
                    )}
                </div>
            </Panel>
        );
    }

    return <ActivityView group={group} activity={activity} reload={reload} />;
}

/** The page once the activity is loaded. */
function ActivityView({ group, activity, reload }) {
    // { kind: 'close' | 'cancel' | 'publish', unit?, title, body, label }
    const [confirming, setConfirming] = useState(null);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');

    const state = ACTIVITY_STATES[activity.state];
    const base = `/groups/${group.id}/activities`;
    const { can } = activity;

    async function confirmAction() {
        setBusy(true);
        setActionError('');
        try {
            if (confirming.kind === 'close') await closeActivity(group.id, activity.id);
            if (confirming.kind === 'cancel') await cancelActivity(group.id, activity.id);
            if (confirming.kind === 'publish') await publishUnitResults(group.id, activity.id, confirming.unit.id);
        } catch (error) {
            setActionError(error.response?.data?.message ?? 'That didn’t work. Try again.');
        } finally {
            setBusy(false);
            setConfirming(null);
            reload();
        }
    }

    const tiles = [
        ['Members', activity.expected],
        ['Submitted', activity.submitted],
        ['Finalized', activity.finalized],
        ['Average', activity.average ?? '—'],
    ];

    return (
        <>
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Pill tone={state.tone}>{state.label}</Pill>
                        <Pill>{activity.type}</Pill>
                    </div>
                    <h2 className="mt-2 text-2xl leading-tight text-ink">{activity.title}</h2>
                    <p className="mt-1 text-xs text-muted">{activityDateLine(activity)}</p>
                </div>

                <div className="flex gap-2">
                    {can.edit && (
                        <Button to={`${base}/${activity.id}/setup`} variant="neutral" size="sm">
                            Edit
                        </Button>
                    )}
                    {can.manage && activity.state === 'open' && (
                        <Button
                            variant="neutral"
                            size="sm"
                            onClick={() =>
                                setConfirming({
                                    kind: 'close',
                                    title: 'Close this activity now?',
                                    body: 'It locks right away. Members who haven’t submitted can’t anymore. Submissions so far stay.',
                                    label: 'Close now',
                                })
                            }
                        >
                            Close now
                        </Button>
                    )}
                    {can.manage && ['scheduled', 'open'].includes(activity.state) && (
                        <Button
                            variant="neutral"
                            size="sm"
                            onClick={() =>
                                setConfirming({
                                    kind: 'cancel',
                                    title: 'Cancel this activity?',
                                    body: 'It stops for every Unit and can’t be reopened. It stays in the list as Cancelled.',
                                    label: 'Cancel activity',
                                })
                            }
                        >
                            Cancel activity
                        </Button>
                    )}
                </div>
            </div>

            {actionError && <p className="mt-3 text-xs text-danger">{actionError}</p>}

            {activity.approval !== 'approved' && (
                <ApprovalPanel group={group} activity={activity} onDone={reload} />
            )}

            <dl className="mt-4 grid grid-cols-4 gap-3">
                {tiles.map(([label, value]) => (
                    <div key={label} className="rounded-card border border-divider bg-white px-4 py-3">
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="mt-1 text-2xl font-semibold text-ink tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>

            <div className="mt-4 grid grid-cols-[1fr_340px] items-start gap-4">
                <div className="flex flex-col gap-4">
                    {activity.units.map((unit) => (
                        <UnitPanel
                            key={unit.id}
                            unit={unit}
                            gradeBase={can.grade ? `/groups/${group.id}/review` : null}
                            canPublish={can.manage && activity.state === 'locked' && !unit.results_published_at}
                            onPublish={() =>
                                setConfirming({
                                    kind: 'publish',
                                    unit,
                                    title: `Publish ${unit.name}’s results?`,
                                    body: 'Its members see their final scores and the Unit leaderboard updates. Submissions without a final score don’t count.',
                                    label: 'Publish results',
                                })
                            }
                        />
                    ))}
                </div>

                <SetupSummary activity={activity} />
            </div>

            <ConfirmDialog
                open={Boolean(confirming)}
                title={confirming?.title}
                confirmLabel={confirming?.label}
                variant={confirming?.kind === 'cancel' ? 'danger' : 'primary'}
                loading={busy}
                loadingText="Saving…"
                onConfirm={confirmAction}
                onCancel={() => setConfirming(null)}
            >
                {confirming?.body}
            </ConfirmDialog>
        </>
    );
}

/**
 * A Coach's activity waiting for a Host: approve it, or send it back with a note.
 * The Coach who wrote it sees where it stands (and the note when it was sent back).
 */
function ApprovalPanel({ group, activity, onDone }) {
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');

    async function decide(kind) {
        setBusy(kind);
        setError('');
        try {
            if (kind === 'approve') await approveActivity(group.id, activity.id, note.trim() || null);
            else await requestActivityChanges(group.id, activity.id, note.trim());
            onDone();
        } catch (failure) {
            setError(getFieldErrors(failure).note ?? failure.response?.data?.message ?? 'That didn’t work. Try again.');
            setBusy(null);
        }
    }

    if (!activity.can.approve) {
        return (
            <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-xs text-[#B84A0F]">
                {activity.approval === 'pending'
                    ? `Waiting for a Co-Host or the Primary Host to approve it${activity.mine ? '' : ` (from ${activity.created_by})`}.`
                    : `Sent back by ${activity.reviewed_by ?? 'a Host'}: “${activity.review_note}”. Edit it to send it again.`}
            </p>
        );
    }

    return (
        <Panel
            className="mt-4 border-accent/40"
            title={`From ${activity.created_by}: waiting for your approval`}
            subtitle="Approved activities open for their Units on the release date. Sending it back lets the Coach fix it first."
        >
            <label className="mt-3 block text-xs font-semibold text-ink">
                Note to the Coach
                <input
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={500}
                    placeholder="Optional when you approve"
                    className="mt-1.5 h-10 w-full rounded-xl border border-divider px-3 text-sm text-ink outline-none focus:border-brand"
                />
            </label>
            {error && <p className="mt-2 text-xs text-danger">{error}</p>}
            <div className="mt-3 flex gap-2">
                <Button variant="neutral" size="sm" disabled={Boolean(busy)} loading={busy === 'changes'} onClick={() => decide('changes')}>
                    Send back
                </Button>
                <Button size="sm" disabled={Boolean(busy)} loading={busy === 'approve'} onClick={() => decide('approve')}>
                    Approve
                </Button>
            </div>
        </Panel>
    );
}

/** One Unit: its numbers, the publish button, and each member's latest submission. */
function UnitPanel({ unit, canPublish, onPublish, gradeBase }) {
    return (
        <Panel
            title={unit.name}
            subtitle={`${unit.submitted} of ${unit.expected} submitted · ${unit.finalized} finalized · average ${unit.average ?? '—'}`}
            action={
                unit.results_published_at ? (
                    <Pill tone="success">Results published</Pill>
                ) : canPublish ? (
                    <Button size="sm" onClick={onPublish}>
                        Publish results
                    </Button>
                ) : null
            }
        >
            {unit.members.length > 0 ? (
                <table className="mt-3 w-full text-sm">
                    <thead>
                        <tr className="border-b border-divider text-left text-xs text-muted">
                            <th className="py-2 font-normal">Member</th>
                            <th className="py-2 font-normal">Status</th>
                            <th className="py-2 font-normal">Submitted</th>
                            <th className="py-2 text-right font-normal">AI</th>
                            <th className="py-2 text-right font-normal">Final</th>
                            {gradeBase && (
                                <th className="py-2">
                                    <span className="sr-only">Grade</span>
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {unit.members.map((member) => (
                            <tr key={member.id} className="border-b border-divider last:border-b-0">
                                <td className="py-2.5 text-ink">{member.name}</td>
                                <td className="py-2.5">
                                    <SubmissionStatus submission={member.submission} />
                                </td>
                                <td className="py-2.5 text-xs text-muted">
                                    {member.submission ? formatEventTime(member.submission.submitted_at) : '—'}
                                </td>
                                <td className="py-2.5 text-right text-ink tabular-nums">{member.submission?.ai_score ?? '—'}</td>
                                <td className="py-2.5 text-right font-semibold text-ink tabular-nums">
                                    {member.submission?.final_score ?? '—'}
                                </td>
                                {gradeBase && (
                                    <td className="py-2.5 pl-3 text-right">
                                        {member.submission && (
                                            <Link
                                                to={`${gradeBase}/${member.submission.id}`}
                                                className="text-xs font-semibold text-brand hover:underline"
                                            >
                                                {member.submission.final_score === null ? 'Grade' : 'Open'}
                                            </Link>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="mt-3 text-sm text-muted">This Unit has no Members yet.</p>
            )}
        </Panel>
    );
}

function SubmissionStatus({ submission }) {
    if (!submission) return <span className="text-xs text-muted">Not submitted</span>;
    if (submission.final_score !== null) return <Pill tone="success">Finalized</Pill>;
    if (submission.status === 'processing') return <Pill tone="info">Scoring</Pill>;
    if (submission.status === 'failed') return <Pill tone="danger">Scoring failed</Pill>;
    return <Pill tone="warning">Needs review</Pill>;
}

/** What members were asked to do. */
function SetupSummary({ activity }) {
    const pillars = activity.criteria.pillars.map((pillar) => `${pillar.name} ${pillar.weight}%`);
    const custom = activity.criteria.custom.map((item) => `${item.name} ${item.weight}%`);

    const rows = [
        ['Opens', formatEventTime(activity.opens_at)],
        ['Locks', formatEventTime(activity.due_at)],
        ['Time limit', `${activity.time_limit_minutes} min`],
        ['Attempts', `${activity.attempts} ${activity.attempts === 1 ? 'take' : 'takes'}`],
        ['Criteria', [...pillars, ...custom].join(' · ')],
    ];

    if (activity.delivery_method === 'practice') {
        rows.push(['Topic', activity.topic ?? '—'], ['Questions', activity.questions.length]);
    } else if (activity.material) {
        rows.push(['Material', `${activity.material.name}${activity.material.slides ? ` · ${activity.material.slides} slides` : ''}`]);
        rows.push(['Sections', activity.sections.map((section) => section.title).join(', ') || '—']);
    } else {
        rows.push(['Material', 'Members upload their own']);
    }

    return (
        <Panel title="Setup">
            {activity.instructions && <p className="mt-2 text-xs text-muted">{activity.instructions}</p>}
            <dl className="mt-3 flex flex-col gap-2 text-xs">
                {rows.map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[90px_1fr] gap-3">
                        <dt className="text-muted">{label}</dt>
                        <dd className="text-ink">{value}</dd>
                    </div>
                ))}
            </dl>
        </Panel>
    );
}
