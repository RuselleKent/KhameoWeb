// FRONTEND ONLY: Activities tab for the Coach of a public group (/groups/:groupId/activities).
// The Coach writes activities; the Primary Host or a Co-Host publishes them. Sample data is at the bottom.
// BACKEND: replace SAMPLE_ACTIVITIES with the activities this Coach created (same shape as MemberActivityCard).

import { Plus } from 'lucide-react';
import { useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import MemberActivityCard from '../../components/MemberActivityCard';

/** The Coach's own activities, each with the next thing to do. */
export default function PublicCoachActivities() {
    const { groupId } = useParams();
    const base = `/groups/${groupId}`;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">Your activities</h2>
                <Button to={`${base}/activities/compose`} size="sm" className="ml-auto">
                    <Plus aria-hidden="true" className="size-4" />
                    New activity
                </Button>
            </div>

            <div className="grid grid-cols-3 gap-4">
                {SAMPLE_ACTIVITIES.map((activity) => (
                    <MemberActivityCard
                        key={activity.id}
                        activity={{
                            ...activity,
                            action: { ...activity.action, to: `${base}${activity.action.opens}` },
                        }}
                    />
                ))}
            </div>

            <p className="text-xs text-muted">
                Your activities go to the Primary Host or a Co-Host, who publish them. Feedback is text only; public
                groups have no scores.
            </p>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// `action.opens` is added to /groups/:groupId ('' is the Feedback queue).
// Edit and Continue editing open the draft in the activity editor.
// ---------------------------------------------------------------------------

const SAMPLE_ACTIVITIES = [
    {
        id: 'storytelling-night',
        title: 'Storytelling Night',
        type: 'Question · 1 prompt',
        status: { label: 'Open · 4 need feedback', tone: 'warning' },
        prompt: '“A small habit that changed your week.” Tell it as a story in up to 5 minutes.',
        chips: ['Due Thu, Oct 30', '5:00 to answer'],
        slots: { taken: 12, total: 12, label: '12 of 12 · 3 waitlist' },
        footer: '10 of 12 submitted',
        action: { label: 'Give feedback', variant: 'primary', opens: '?activity=storytelling-night' },
    },
    {
        id: 'impromptu-monday',
        title: 'Impromptu Monday',
        type: 'Question · 3 questions',
        status: { label: 'Waiting to be published', tone: 'neutral' },
        prompt: '3 questions about life, one at a time: your first-year self, a hard lesson, a moment you’re proud of.',
        chips: ['Due Mon, Nov 2', '1:00 each', '15s think time'],
        slots: { taken: 0, total: 12, label: '0 of 12 · opens on publish' },
        footer: 'Host or Co-Host publishes it',
        action: { label: 'Edit', variant: 'neutral', opens: '/activities/impromptu-monday/edit' },
    },
    {
        id: 'lightning-talks',
        title: 'Lightning Talks',
        type: 'Question · 1 prompt',
        status: { label: 'Open', tone: 'success' },
        prompt: '“One idea you wish more people knew.” Make your point in 2 minutes.',
        chips: ['Due Fri, Nov 6', '2:00 to answer'],
        slots: { taken: 8, total: 20, label: '8 of 20 joined' },
        footer: 'No submissions yet',
        action: { label: 'View', variant: 'neutral', opens: '?activity=lightning-talks' },
    },
    {
        id: 'poetry-spoken-word',
        title: 'Poetry & Spoken Word',
        type: 'Question · 1 prompt',
        status: { label: 'Draft', tone: 'neutral' },
        prompt: 'Perform an original piece about home. The Coach is still drafting the prompt.',
        chips: ['Due Fri, Nov 13', '4:00 to answer'],
        slots: { taken: 0, total: 15, label: '15 slots planned' },
        footer: 'Finish the prompt to send it for publishing',
        action: { label: 'Continue editing', variant: 'primary', opens: '/activities/poetry-spoken-word/edit' },
    },
    {
        id: 'persuasive-minute',
        title: 'Persuasive Minute',
        type: 'Question · 1 prompt',
        status: { label: 'Closed', tone: 'neutral' },
        prompt: '“Convince us to try one thing this week.” 60 seconds, one clear ask.',
        chips: ['Closed Oct 14', '1:00 to answer'],
        slots: { taken: 10, total: 10, label: '10 of 10 · all submitted', closed: true },
        footer: '9 feedback given · in the Feed',
        action: { label: 'View in Feed', variant: 'neutral', opens: '/feed' },
    },
];