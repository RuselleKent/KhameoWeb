// FRONTEND ONLY: one of your submissions, with your recording and coach feedback. Sample data, no backend calls.

import { useEffect, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { useAuth } from '../../../../hooks/useAuth';
import AudioClip from '../../components/AudioClip';
import Pill from '../../components/Pill';

/**
 * /groups/:groupId/submissions/:submissionId
 * Left: the question you answered and your recording. Right: your Coach's feedback (private to you).
 */
export default function SubmissionDetail() {
    const { groupId, submissionId } = useParams();
    const { setPageCrumb } = useOutletContext();
    const { user } = useAuth();
    const [playing, setPlaying] = useState(false);

    // FRONTEND ONLY: look the submission up in the sample data.
    const submission = SAMPLE_SUBMISSIONS[submissionId];

    useEffect(() => {
        setPageCrumb(`My submissions / ${submission?.title ?? 'Submission'}`);
        return () => setPageCrumb(null);
    }, [submission, setPageCrumb]);

    if (!submission) {
        return (
            <div className="rounded-card border border-divider bg-white p-8 text-center">
                <p className="text-sm text-muted">This submission doesn't exist.</p>
                <Button to={`/groups/${groupId}/submissions`} variant="secondary" size="sm" className="mt-4">
                    Back to My submissions
                </Button>
            </div>
        );
    }

    const { feedback } = submission;

    return (
        <div>
            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">Your submission · {submission.title}</h2>
                <Pill>Slot #{submission.slot}</Pill>
                <Pill>{submission.graded ? 'Graded' : 'Not graded'}</Pill>
                <Button to={`/groups/${groupId}/feed`} variant="neutral" size="sm" className="ml-auto">
                    Back to feed
                </Button>
            </div>

            <div className="mt-4 grid grid-cols-[1fr_360px] items-start gap-4">
                <section className="rounded-card border border-divider bg-white p-4">
                    <p className="text-xs text-muted">QUESTION · shown when you started</p>
                    <h3 className="mt-1 font-sans text-base font-semibold text-ink">{submission.prompt}</h3>

                    <AudioClip
                        className="mt-3 py-8"
                        duration={submission.duration}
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
                        <p className="text-xs text-muted">Your post · members can clap for it</p>
                    </div>
                </section>

                <aside className="space-y-3">
                    <section className="rounded-card border border-divider bg-white p-4">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="font-sans text-sm font-semibold text-ink">Overall feedback from your Coach</h3>
                            {feedback && <Pill tone="success">{feedback.date}</Pill>}
                        </div>
                        {feedback ? (
                            <>
                                <p className="mt-2 text-xs leading-5 text-ink">{feedback.text}</p>
                                <p className="mt-2 text-xs text-muted">
                                    From {feedback.coach} (Coach) · {feedback.sentAt}
                                </p>
                            </>
                        ) : (
                            <p className="mt-2 text-xs text-muted">No feedback yet. You'll be notified when it arrives.</p>
                        )}
                    </section>

                    {/* Solo Practice isn't built yet; this goes to its placeholder page. */}
                    <Button
                        to="/practice"
                        size="sm"
                        variant="ghostBrand"
                        className="w-full bg-brand-soft"
                    >
                        Practice this in Solo
                    </Button>
                </aside>
            </div>
        </div>
    );
}

// FRONTEND ONLY: sample data below, keyed by the id in the URL (same ids as MySubmissions).
// Replace with the submission from the backend.

const SAMPLE_SUBMISSIONS = {
    'storytelling-night': {
        title: 'Storytelling Night',
        slot: 7,
        graded: false,
        prompt: 'Tell us about a small habit that changed your week.',
        duration: '4:20',
        claps: 24,
        feedback: {
            date: 'Oct 31',
            text:
                'Your opening question had the whole room leaning in, and the jeepney walk made the story feel real. ' +
                'Two things for next Monday: slow down at the turning point (around 1:12), and end on one clear ' +
                'takeaway instead of a recap.',
            coach: 'Andrea Lim',
            sentAt: 'Oct 31, 10:42 AM',
        },
    },
    'impromptu-monday-oct-21': {
        title: 'Impromptu Monday · Oct 21',
        slot: 3,
        graded: false,
        prompt: 'What would you tell your first-year self?',
        duration: '3:00',
        claps: 86,
        feedback: {
            date: 'Oct 22',
            text:
                'Great energy across all three answers. You used the 15 seconds of think time well. ' +
                'Try one concrete example per answer so each point sticks.',
            coach: 'Andrea Lim',
            sentAt: 'Oct 22, 9:15 AM',
        },
    },
    'persuasive-minute': {
        title: 'Persuasive Minute',
        slot: 2,
        graded: false,
        prompt: 'Convince us to try one thing this week.',
        duration: '1:00',
        claps: 31,
        feedback: null,
    },
};