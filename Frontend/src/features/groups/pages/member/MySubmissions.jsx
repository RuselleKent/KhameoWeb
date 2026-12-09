// "My submissions" (/groups/:groupId/submissions) for a Member of a public group: everything they submitted
// here, newest first. From getMySubmissions() in public.api.js. "View" opens SubmissionDetail.

import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatShortDay } from '../../../home/dates';
import useLoad from '../../../settings/useLoad';
import PageState from '../../components/PageState';
import Pill from '../../components/Pill';
import { formatSeconds } from '../../components/timeAgo';
import { getMySubmissions } from '../../public.api';

export default function MySubmissions() {
    const { group } = useOutletContext();
    const load = useCallback(() => getMySubmissions(group.id), [group.id]);
    const { data, loading, error, reload } = useLoad(load);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="your submissions">
            {data && (
                <div>
                    <div className="flex items-baseline gap-3">
                        <h2 className="text-xl leading-tight text-ink">My submissions</h2>
                        <p className="text-xs text-muted">Only you can see your Coach feedback</p>
                    </div>

                    {data.submissions.length > 0 ? (
                        <ul className="mt-4 space-y-3">
                            {data.submissions.map((submission) => (
                                <li key={submission.id} className="flex items-center gap-4 rounded-card border border-divider bg-white p-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <h3 className="truncate text-base leading-tight text-ink">{submission.title}</h3>
                                            {submission.slot && <Pill>Slot #{submission.slot}</Pill>}
                                            <Pill tone={submission.feedback_received ? 'success' : 'neutral'}>
                                                {submission.feedback_received ? 'Feedback received' : 'Submitted'}
                                            </Pill>
                                        </div>
                                        <p className="mt-1 text-xs text-muted">
                                            {submission.type} · submitted {formatShortDay(submission.submitted_at)} ·{' '}
                                            {formatSeconds(submission.duration_seconds)} · Clap · {submission.claps}
                                        </p>
                                    </div>
                                    <Button to={`/groups/${group.id}/submissions/${submission.id}`} variant="secondary" size="sm">
                                        View
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-4 rounded-card border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
                            You haven’t submitted anything here yet. Join an activity on the Activities tab.
                        </p>
                    )}
                </div>
            )}
        </PageState>
    );
}
