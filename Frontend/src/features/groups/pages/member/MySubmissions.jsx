// FRONTEND ONLY: a Member's "My submissions" tab. Sample data, no backend calls.

import Button from '../../../../components/ui/Button';
import Pill from '../../components/Pill';

/**
 * Everything you submitted in this group, newest first.
 * "View" opens one submission (SubmissionDetail) with your recording and coach feedback.
 */
export default function MySubmissions() {
    return (
        <div>
            <div className="flex items-baseline gap-3">
                <h2 className="text-xl leading-tight text-ink">My submissions</h2>
                <p className="text-xs text-muted">Only you can see your coach feedback</p>
            </div>

            <ul className="mt-4 space-y-3">
                {SAMPLE_SUBMISSIONS.map((submission) => (
                    <li
                        key={submission.id}
                        className="flex items-center gap-4 rounded-card border border-divider bg-white p-4"
                    >
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <h3 className="truncate text-base leading-tight text-ink">{submission.title}</h3>
                                <Pill>Slot #{submission.slot}</Pill>
                                <Pill tone={submission.status.tone}>{submission.status.label}</Pill>
                            </div>
                            <p className="mt-1 text-xs text-muted">
                                {submission.type} · submitted {submission.submitted} · {submission.duration} · Clap ·{' '}
                                {submission.claps}
                            </p>
                        </div>
                        {/* Relative link: /groups/:groupId/submissions/:submissionId */}
                        <Button to={submission.id} variant="secondary" size="sm">
                            View
                        </Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// FRONTEND ONLY: sample data below (same ids as SubmissionDetail). Replace with your submissions from the backend.

const SAMPLE_SUBMISSIONS = [
    {
        id: 'storytelling-night',
        title: 'Storytelling Night',
        type: 'Question · 1 prompt',
        slot: 7,
        submitted: 'Oct 30',
        duration: '4:20',
        claps: 24,
        status: { label: 'Feedback received', tone: 'success' },
    },
    {
        id: 'impromptu-monday-oct-21',
        title: 'Impromptu Monday · Oct 21',
        type: 'Question · 3 questions',
        slot: 3,
        submitted: 'Oct 21',
        duration: '3:00',
        claps: 86,
        status: { label: 'Feedback received', tone: 'success' },
    },
    {
        id: 'persuasive-minute',
        title: 'Persuasive Minute',
        type: 'Question · 1 prompt',
        slot: 2,
        submitted: 'Oct 14',
        duration: '1:00',
        claps: 31,
        status: { label: 'Submitted', tone: 'neutral' },
    },
];