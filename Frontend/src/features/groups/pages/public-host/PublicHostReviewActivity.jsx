// FRONTEND ONLY: the Primary Host reviews an activity their Coach made, then publishes it
// (/groups/:groupId/activities/:activityId/review). Sample data is at the bottom. No backend calls.
// BACKEND: load the activity by `activityId`; "Publish" and "Request changes" become API calls that send `note`.

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Alert from '../../../../components/ui/Alert';
import Button from '../../../../components/ui/Button';
import Panel from '../../components/Panel';
import Pill from '../../components/Pill';

/** One activity waiting for the Primary Host: its details, a note to the Coach, and Publish. */
export default function PublicHostReviewActivity() {
    const { groupId, activityId } = useParams();
    const navigate = useNavigate();
    const activity = SAMPLE_REVIEWS[activityId];
    const activitiesPath = `/groups/${groupId}/activities`;

    const [note, setNote] = useState(DEFAULT_NOTE);
    // FRONTEND ONLY: true after "Request changes". BACKEND: comes from the activity's status.
    const [sentBack, setSentBack] = useState(false);

    if (!activity) {
        return (
            <Panel className="py-12 text-center">
                <p className="text-sm font-semibold text-ink">Nothing to review</p>
                <p className="mt-1 text-sm text-muted">This activity isn't waiting for you.</p>
                <Button to={activitiesPath} variant="secondary" size="sm" className="mt-4">
                    Back to activities
                </Button>
            </Panel>
        );
    }

    // FRONTEND ONLY: the Activities tab reads `published` and shows the activity as open.
    // BACKEND: call the "publish activity" endpoint first, then go back.
    function publish() {
        navigate(activitiesPath, { state: { published: activityId } });
    }

    return (
        <div className="grid grid-cols-[1fr_340px] items-start gap-4">
            <Panel>
                <div className="flex items-center gap-3">
                    <h2 className="text-xl leading-tight text-ink">{activity.title}</h2>
                    <Pill tone={sentBack ? 'neutral' : 'warning'}>
                        {sentBack ? 'Sent back to Coach' : 'Waiting for you'}
                    </Pill>
                </div>
                <p className="mt-1 text-xs text-muted">{activity.createdBy}</p>

                <dl className="mt-3">
                    {activity.details.map((row) => (
                        <div key={row.label} className="grid grid-cols-[120px_1fr] gap-4 border-t border-divider py-3.5">
                            <dt className="text-sm text-muted">{row.label}</dt>
                            <dd className="text-sm text-ink">{row.value}</dd>
                        </div>
                    ))}
                </dl>

                <label className="mt-2 block border-t border-divider pt-3">
                    <span className="text-xs font-semibold text-ink">Note to your Coach (optional)</span>
                    <input
                        type="text"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        disabled={sentBack}
                        className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand disabled:bg-canvas"
                    />
                </label>

                {sentBack ? (
                    <Alert variant="success" title="Sent back to your Coach" className="mt-4">
                        They'll see your note and send the activity back when it's ready.
                    </Alert>
                ) : (
                    <div className="mt-4 flex justify-end gap-2">
                        <Button variant="neutral" size="sm" onClick={() => setSentBack(true)}>
                            Request changes
                        </Button>
                        <Button size="sm" onClick={publish}>
                            Publish
                        </Button>
                    </div>
                )}
            </Panel>

            <Panel title="After you approve">
                <p className="mt-2 text-xs leading-relaxed text-muted">
                    Members see {activity.title} with {activity.slotCount} open slots. Your Coach gets a notification.
                    Once every submission is ready, they're published and members can react. No comments.
                </p>
            </Panel>
        </div>
    );
}

const DEFAULT_NOTE = 'Looks good. Publish it once every submission is ready.';

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page, keyed by activity id. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_REVIEWS = {
    'impromptu-monday': {
        title: 'Impromptu Monday',
        createdBy: 'Created by your Coach · 1h ago',
        slotCount: 12,
        details: [
            { label: 'Mode', value: 'Question · not graded' },
            { label: 'Prompt', value: 'What would you tell your first-year self?' },
            { label: 'Due', value: 'Mon, Nov 2 · 11:59 PM' },
            { label: 'Time limit', value: '3:00 · up to 3 attempts' },
            { label: 'Slots', value: '12 · waitlist on · release unused 24h before due' },
        ],
    },
};