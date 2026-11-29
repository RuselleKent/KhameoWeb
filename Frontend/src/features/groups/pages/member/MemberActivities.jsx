// FRONTEND ONLY: a Member's Activities tab (first tab of a group they joined). Sample data, no backend calls.

import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import MemberActivityCard from '../../components/MemberActivityCard';
import StatCard from '../../components/StatCard';

/**
 * What a Member sees first in a group: the next thing due, their numbers,
 * the activities open now (join, open or get notified) and past activities.
 */
export default function MemberActivities() {
    // FRONTEND ONLY: which activities you joined or asked to be notified about. Not saved anywhere.
    const [joined, setJoined] = useState([]);
    const [notified, setNotified] = useState([]);

    // Applies what you clicked on this page to the sample cards.
    function withYourChoices(activity) {
        if (activity.id === 'lightning-talks' && joined.includes(activity.id)) {
            const slot = activity.slots.taken + 1;
            return {
                ...activity,
                status: { label: `Joined · Slot #${slot}`, tone: 'success' },
                slots: { ...activity.slots, taken: slot, label: `${slot} of ${activity.slots.total} joined` },
                footer: "You're in. Recording opens when it's published.",
                action: { label: 'Joined', disabled: true },
            };
        }
        if (activity.id === 'poetry-spoken-word' && notified.includes(activity.id)) {
            return {
                ...activity,
                footer: "We'll let you know when it opens",
                action: { label: 'Notifying you', variant: 'neutral' },
            };
        }
        return activity;
    }

    // FRONTEND ONLY: "Join activity" and "Notify me" only change this page. Opening an activity isn't built yet.
    function handleAction(activity) {
        if (activity.id === 'lightning-talks') {
            setJoined((ids) => [...ids, activity.id]);
        } else if (activity.id === 'poetry-spoken-word') {
            setNotified((ids) =>
                ids.includes(activity.id) ? ids.filter((id) => id !== activity.id) : [...ids, activity.id],
            );
        }
    }

    return (
        <div className="space-y-6">
            <section className="flex items-center gap-4 rounded-card border border-accent/30 bg-accent-soft p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-ink">
                    <CalendarClock aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#B84A0F]">{DUE_NEXT.due}</p>
                    <h2 className="mt-0.5 text-base leading-tight text-ink">{DUE_NEXT.title}</h2>
                    <p className="mt-0.5 text-xs text-muted">{DUE_NEXT.note}</p>
                </div>
                {/* FRONTEND ONLY: the activity screen isn't built yet. */}
                <Button variant="accent" size="sm">
                    Open activity
                </Button>
            </section>

            <section aria-label="Your numbers" className="grid grid-cols-4 gap-4">
                {STATS.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </section>

            <section>
                <h2 className="text-lg leading-tight text-ink">Open now</h2>
                <p className="mt-1 text-xs text-muted">Join an activity to get a slot. You record once it opens.</p>
                <div className="mt-3 grid grid-cols-3 gap-4">
                    {OPEN_ACTIVITIES.map(withYourChoices).map((activity) => (
                        <MemberActivityCard
                            key={activity.id}
                            activity={activity}
                            onAction={() => handleAction(activity)}
                        />
                    ))}
                </div>
            </section>

            <section>
                <h2 className="text-lg leading-tight text-ink">Past activities</h2>
                <p className="mt-1 text-xs text-muted">Your recordings, reactions and coach feedback.</p>
                <div className="mt-3 grid grid-cols-3 gap-4">
                    {PAST_ACTIVITIES.map((activity) => (
                        // "View" opens your submission (relative link: submissions/:submissionId).
                        <MemberActivityCard key={activity.id} activity={activity} />
                    ))}
                </div>
            </section>
        </div>
    );
}

// FRONTEND ONLY: sample data below. Replace with the Member's activities from the backend.

const DUE_NEXT = {
    due: 'Due Friday, Oct 30 · 11:59 PM',
    title: 'Storytelling Night · Question · 5:00',
    note: 'Question · not graded · you have 1 draft attempt',
};

const STATS = [
    { label: 'Submitted', value: '3 of 4', note: 'Activities this term' },
    { label: 'Reactions received', value: '57', note: 'Across 3 activities' },
    { label: 'Coach feedback', value: '3 received', note: 'Impromptu Monday' },
    { label: 'Streak', value: '3 weeks', note: 'Keep it going', highlight: true },
];

const OPEN_ACTIVITIES = [
    {
        id: 'impromptu-monday',
        title: 'Impromptu Monday',
        type: 'Question · 3 questions',
        status: { label: 'Joined · Slot #4', tone: 'success' },
        prompt: '"Answer three surprise questions, one minute each."',
        chips: ['Due Mon, Nov 2', '1:00 each', '15s think time'],
        slots: { taken: 8, total: 12, label: '8 of 12 joined' },
        footer: "You're in. Recording opens when it's published.",
        action: { label: 'Opens Mon, Nov 2', disabled: true },
    },
    {
        id: 'storytelling-night',
        title: 'Storytelling Night',
        type: 'Question · 1 prompt',
        status: { label: 'Your draft · not submitted', tone: 'warning' },
        prompt: '"Tell us about a time a stranger changed your day."',
        chips: ['Due Thu, Oct 30', '5:00 to answer'],
        slots: { taken: 12, total: 12, label: '12 of 12 · 3 waitlist' },
        footer: 'Slot #7 is yours · 1 draft attempt',
        action: { label: 'Open activity', variant: 'primary' },
    },
    {
        id: 'lightning-talks',
        title: 'Lightning Talks',
        type: 'Question · 1 prompt',
        status: { label: 'Open', tone: 'info' },
        prompt: '"Teach us one thing you know well in two minutes."',
        chips: ['Due Fri, Nov 6', '2:00 to answer'],
        slots: { taken: 8, total: 20, label: '8 of 20 joined' },
        footer: '12 slots left',
        action: { label: 'Join activity', variant: 'primary' },
    },
    {
        id: 'poetry-spoken-word',
        title: 'Poetry & Spoken Word',
        type: 'Question · 1 prompt',
        status: { label: 'Opens Nov 13', tone: 'neutral' },
        prompt: 'The prompt is shown to members who join once it opens.',
        chips: ['Due Fri, Nov 13', '4:00 to answer'],
        slots: { taken: 0, total: 15, label: '15 slots planned' },
        footer: "Slots open when it's published",
        action: { label: 'Notify me' },
    },
];

const PAST_ACTIVITIES = [
    {
        id: 'impromptu-monday-oct-21',
        title: 'Impromptu Monday · Oct 21',
        type: 'Question · 3 questions',
        status: { label: 'Feedback received', tone: 'success' },
        chips: ['Published', '86 reactions', 'Slot #3'],
        footer: 'Coach feedback from Andrea Lim',
        action: { label: 'View', to: 'submissions/impromptu-monday-oct-21' },
    },
    {
        id: 'persuasive-minute',
        title: 'Persuasive Minute',
        type: 'Question · 1 prompt',
        status: { label: 'Submitted', tone: 'neutral' },
        chips: ['Closed Oct 14', '1:00 to answer', 'Slot #2'],
        footer: '31 reactions',
        action: { label: 'View', to: 'submissions/persuasive-minute' },
    },
];