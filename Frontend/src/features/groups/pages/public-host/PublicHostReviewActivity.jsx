// The Primary Host or a Co-Host reviews an activity their Coach wrote, then publishes it or sends it back
// (/groups/:groupId/activities/:activityId/review). From getPublicActivity(), publishPublicActivity() and
// sendBackPublicActivity() in public.api.js (docs/api-public-groups.md section 2).

import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import { formatEventTime } from '../../../../lib/formatDate';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';
import { formatSeconds, timeAgo } from '../../components/timeAgo';
import { getPublicActivity, publishPublicActivity, sendBackPublicActivity } from '../../public.api';

const DEFAULT_NOTE = 'Looks good. Publish it once every submission is ready.';

export default function PublicHostReviewActivity() {
    const { activityId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const load = useCallback(() => getPublicActivity(group.id, activityId), [group.id, activityId]);
    const { data, loading, error, reload } = useLoad(load);

    useEffect(() => {
        setPageCrumb(`Activities / ${data?.title ?? 'Activity'} / Review`);
        return () => setPageCrumb(null);
    }, [data?.title, setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="this activity">
            {data && <ReviewView group={group} activity={data} />}
        </PageState>
    );
}

function ReviewView({ group, activity }) {
    const navigate = useNavigate();
    const [note, setNote] = useState(DEFAULT_NOTE);
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');
    const [sentBack, setSentBack] = useState(activity.approval === 'changes_requested');
    const activitiesPath = `/groups/${group.id}/activities`;
    const waiting = activity.approval === 'pending' && !sentBack;

    const details = [
        ['Mode', `${activity.type} · not graded`],
        ['Questions', activity.questions.map((question, index) => `${index + 1}. ${question}`).join('\n')],
        ['Due', formatEventTime(activity.due_at)],
        ['Time limit', `${formatSeconds(activity.answer_seconds)} per question · up to ${activity.attempts} attempts`],
        ['Think time', activity.think_seconds ? `${activity.think_seconds} seconds` : 'None'],
        ['Slots', `${activity.slot_count} · waitlist ${activity.waitlist_enabled ? 'on' : 'off'} · unused slots release 24h before due`],
    ];

    async function decide(kind) {
        setBusy(kind);
        setError('');
        try {
            if (kind === 'publish') {
                await publishPublicActivity(group.id, activity.id, note.trim() || null);
                navigate(`${activitiesPath}/${activity.id}/slots`);
                return;
            }
            await sendBackPublicActivity(group.id, activity.id, note.trim());
            setSentBack(true);
        } catch (failure) {
            setError(failure.response?.data?.errors?.note?.[0] ?? failure.response?.data?.message ?? 'That didn’t work. Try again.');
        } finally {
            setBusy(null);
        }
    }

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <Panel>
                <div className="flex items-center gap-3">
                    <h2 className="text-xl leading-tight text-ink">{activity.title}</h2>
                    <Pill tone={waiting ? 'warning' : 'neutral'}>
                        {sentBack ? 'Sent back to Coach' : waiting ? 'Waiting for you' : 'Already published'}
                    </Pill>
                </div>
                <p className="mt-1 text-xs text-muted">
                    Created by {activity.created_by ?? 'your Coach'} · {timeAgo(activity.opens_at)}
                </p>

                <dl className="mt-3">
                    {details.map(([label, value]) => (
                        <div key={label} className="grid grid-cols-[120px_1fr] gap-4 border-t border-divider py-3.5">
                            <dt className="text-sm text-muted">{label}</dt>
                            <dd className="text-sm whitespace-pre-line text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>

                <label className="mt-2 block border-t border-divider pt-3">
                    <span className="text-xs font-semibold text-ink">Note to your Coach (needed when you send it back)</span>
                    <input
                        type="text"
                        value={note}
                        maxLength={500}
                        onChange={(event) => setNote(event.target.value)}
                        disabled={!waiting}
                        className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand disabled:bg-canvas"
                    />
                </label>
                {error && <p className="mt-2 text-xs text-danger">{error}</p>}

                {sentBack ? (
                    <Alert variant="success" title="Sent back to your Coach" className="mt-4">
                        They’ll see your note and send the activity again when it’s ready.
                    </Alert>
                ) : waiting ? (
                    <div className="mt-4 flex justify-end gap-2">
                        <Button variant="neutral" size="sm" disabled={Boolean(busy)} loading={busy === 'back'} onClick={() => decide('back')}>
                            Request changes
                        </Button>
                        <Button size="sm" disabled={Boolean(busy)} loading={busy === 'publish'} onClick={() => decide('publish')}>
                            Publish
                        </Button>
                    </div>
                ) : (
                    <Button to={`${activitiesPath}/${activity.id}/slots`} size="sm" className="mt-4">
                        Open slot board
                    </Button>
                )}
            </Panel>

            <Panel title="After you publish">
                <p className="mt-2 text-xs leading-relaxed text-muted">
                    Members see {activity.title} with {activity.slot_count} open slots and can join right away. When it
                    closes, post the submissions to the Feed so members can clap. No comments.
                </p>
            </Panel>
        </div>
    );
}
