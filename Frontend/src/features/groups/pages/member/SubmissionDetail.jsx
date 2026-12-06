// One of your submissions in a public group (/groups/:groupId/submissions/:submissionId): the question, your
// recording, your Claps, and your Coach's feedback (private to you). From getMySubmission() in public.api.js
// (docs/api-public-groups.md section 6).

import { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { formatEventTime } from '../../../../lib/formatDate';
import { formatShortDay } from '../../../home/dates';
import { useAuth } from '../../../../hooks/useAuth';
import useLoad from '../../../settings/useLoad';
import AudioClip from '../../components/AudioClip';
import PageState from '../../components/PageState';
import Pill from '../../components/Pill';
import { formatSeconds } from '../../components/timeAgo';
import { getMySubmission } from '../../public.api';

export default function SubmissionDetail() {
    const { submissionId } = useParams();
    const { group, setPageCrumb } = useOutletContext();
    const { user } = useAuth();
    const [playing, setPlaying] = useState(false);
    const load = useCallback(() => getMySubmission(group.id, submissionId), [group.id, submissionId]);
    const { data: submission, loading, error, reload } = useLoad(load);

    useEffect(() => {
        setPageCrumb(`My submissions / ${submission?.title ?? 'Submission'}`);
        return () => setPageCrumb(null);
    }, [submission?.title, setPageCrumb]);

    return (
        <PageState loading={loading} error={error} onRetry={reload} label="this submission">
            {submission && (
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className="text-xl leading-tight text-ink">Your submission · {submission.title}</h2>
                        {submission.slot && <Pill>Slot #{submission.slot}</Pill>}
                        <Pill tone={submission.published ? 'success' : 'neutral'}>
                            {submission.published ? 'In the Feed' : 'Not in the Feed yet'}
                        </Pill>
                        <Button to={`/groups/${group.id}/submissions`} variant="neutral" size="sm" className="ml-auto">
                            Back to My submissions
                        </Button>
                    </div>

                    <div className="mt-4 grid grid-cols-[1fr_360px] items-start gap-4">
                        <section className="rounded-card border border-divider bg-white p-4">
                            <p className="text-xs text-muted">
                                {submission.questions.length > 1 ? `${submission.questions.length} QUESTIONS` : 'QUESTION'} · shown when
                                you started
                            </p>
                            {submission.questions.map((question) => (
                                <h3 key={question} className="mt-1 font-sans text-base font-semibold text-ink">
                                    {question}
                                </h3>
                            ))}

                            <AudioClip
                                className="mt-3 py-8"
                                duration={formatSeconds(submission.duration_seconds)}
                                seed={user?.display_name || user?.name || 'You'}
                                playing={playing}
                                onPlay={() => setPlaying((value) => !value)}
                                label="your recording"
                            />

                            <div className="mt-3 flex items-center justify-between gap-3">
                                <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold text-ink">
                                    <span aria-hidden="true">👏 </span>
                                    Clap · {submission.claps}
                                </span>
                                <p className="text-xs text-muted">
                                    Submitted {formatEventTime(submission.submitted_at)}
                                    {submission.published ? ' · members can clap for it' : ''}
                                </p>
                            </div>
                        </section>

                        <aside className="space-y-3">
                            <section className="rounded-card border border-divider bg-white p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-sans text-sm font-semibold text-ink">Overall feedback from your Coach</h3>
                                    {submission.feedback && <Pill tone="success">{formatShortDay(submission.feedback.sent_at)}</Pill>}
                                </div>
                                {submission.feedback ? (
                                    <>
                                        <p className="mt-2 text-xs leading-5 whitespace-pre-line text-ink">{submission.feedback.text}</p>
                                        <p className="mt-2 text-xs text-muted">
                                            From {submission.feedback.coach} (Coach) · {formatEventTime(submission.feedback.sent_at)}
                                        </p>
                                    </>
                                ) : (
                                    <p className="mt-2 text-xs text-muted">No feedback yet. It shows here when your Coach sends it.</p>
                                )}
                            </section>

                            <Button to="/practice" size="sm" variant="ghostBrand" className="w-full bg-brand-soft">
                                Practice this in Solo
                            </Button>
                        </aside>
                    </div>
                </div>
            )}
        </PageState>
    );
}
