// FRONTEND ONLY: Activities tab for the Primary Host and Co-Hosts of a public group (/groups/:groupId/activities).
// Both can publish Coach Questions and manage slots, so they share this page; only the note at the bottom differs.
// Sample data is at the bottom. "Review and publish" opens the review page; "Manage slots" opens the slot board.

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useLocation, useOutletContext, useParams } from 'react-router-dom';
import Button from '../../../../components/ui/Button';
import { cn } from '../../../../lib/utils';
import MemberActivityCard from '../../components/MemberActivityCard';
import Pill from '../../components/Pill';

// Filter chips. `id` matches each activity's `category`.
const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'publishing', label: 'Needs publishing' },
    { id: 'open', label: 'Open' },
    { id: 'draft', label: 'Draft' },
    { id: 'closed', label: 'Closed' },
];

/**
 * Every activity in the public group. Each activity owns its slots; members join to take one.
 * The Primary Host or a Co-Host publishes the Coach’s questions and manages slots.
 */
export default function PublicHostActivities() {
    const { groupId } = useParams();
    const { group } = useOutletContext();
    const { state } = useLocation();
    const [filter, setFilter] = useState('all');
    // FRONTEND ONLY: the review page sends back `{ published: activityId }` after "Publish".
    // BACKEND: not needed; the activity list from the API will already show it as open.
    const publishedId = state?.published;

    const activities = SAMPLE_ACTIVITIES.map((activity) =>
        activity.id === publishedId ? asPublished(activity) : activity,
    );
    const visible = activities.filter((activity) => filter === 'all' || activity.category === filter);

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <h2 className="text-xl leading-tight text-ink">Activities</h2>
                <Pill>{SAMPLE_ACTIVITIES.length} activities</Pill>
                <Button to={`/groups/${groupId}/activities/compose`} size="sm" className="ml-auto">
                    <Plus aria-hidden="true" className="size-4" />
                    New activity
                </Button>
            </div>

            <p className="rounded-xl bg-brand-soft px-4 py-3 text-xs text-brand-dark">
                Each activity owns its slots. Members join an activity to take one of its slots. Only members who join
                can see the prompt and record. An activity can open up to {MAX_SLOTS} slots (50% of the group’s{' '}
                {GROUP_MEMBERS} members).
            </p>

            <div role="group" aria-label="Filter activities" className="inline-flex gap-1 rounded-xl bg-divider/70 p-1">
                {FILTERS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        aria-pressed={filter === item.id}
                        onClick={() => setFilter(item.id)}
                        className={cn(
                            'h-8 rounded-lg px-3 text-xs font-semibold transition-colors',
                            filter === item.id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
                        )}
                    >
                        {item.label} ·{' '}
                        {item.id === 'all'
                            ? activities.length
                            : activities.filter((activity) => activity.category === item.id).length}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-3 gap-4">
                {visible.map((activity) => (
                    <MemberActivityCard
                        key={activity.id}
                        activity={{ ...activity, action: withLink(activity.action, groupId) }}
                    />
                ))}
            </div>

            <p className="text-xs text-muted">
                {group.role === 'publicCohost' && 'Co-Hosts create, publish and manage slots. '}
                The Primary Host, Co-Host and Coach can all create activities. Slots per activity can’t exceed{' '}
                {MAX_SLOTS}.
            </p>
        </div>
    );
}

/** How an activity looks right after the Primary Host publishes it. */
function asPublished(activity) {
    return {
        ...activity,
        category: 'open',
        status: { label: 'Open', tone: 'success' },
        slots: { ...activity.slots, label: `0 of ${activity.slots.total} joined` },
        footer: 'Published just now',
        action: { label: 'Manage slots', opens: `activities/${activity.id}/slots` },
    };
}

/** Turns an action's `opens` (a page under the group) into a link. */
function withLink(action, groupId) {
    return action.opens ? { ...action, to: `/groups/${groupId}/${action.opens}` } : action;
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: placeholder data for this page. Replace with the backend later.
// Same shape as MemberActivityCard expects, plus `category` for the filter chips.
// ---------------------------------------------------------------------------

const GROUP_MEMBERS = 248;
const MAX_SLOTS = Math.floor(GROUP_MEMBERS / 2);

const SAMPLE_ACTIVITIES = [
    {
        id: 'storytelling-night',
        category: 'open',
        title: 'Storytelling Night',
        type: 'Question · 1 prompt',
        status: { label: 'Open · slots full', tone: 'danger' },
        prompt: '“A small habit that changed your week.” Tell it as a story in up to 5 minutes.',
        chips: ['Due Thu, Oct 30', '5:00 to answer'],
        slots: { taken: 12, total: 12, label: '12 of 12 · 3 waitlist' },
        footer: '10 submitted · 1 no attempt',
        action: { label: 'Manage slots', variant: 'primary', opens: 'activities/storytelling-night/slots' },
    },
    {
        id: 'impromptu-monday',
        category: 'publishing',
        title: 'Impromptu Monday',
        type: 'Question · 3 questions',
        status: { label: 'Ready to publish', tone: 'warning' },
        prompt: '3 questions about life, one at a time: your first-year self, a hard lesson, a moment you’re proud of.',
        chips: ['Due Mon, Nov 2', '1:00 each', '15s think time'],
        slots: { taken: 0, total: 12, label: '0 of 12 · opens on publish' },
        footer: 'From your Coach · 1h ago',
        action: { label: 'Review and publish', variant: 'primary', opens: 'activities/impromptu-monday/review' },
    },
    {
        id: 'lightning-talks',
        category: 'open',
        title: 'Lightning Talks',
        type: 'Question · 1 prompt',
        status: { label: 'Open', tone: 'success' },
        prompt: '“One idea you wish more people knew.” Make your point in 2 minutes.',
        chips: ['Due Fri, Nov 6', '2:00 to answer'],
        slots: { taken: 8, total: 20, label: '8 of 20 joined' },
        footer: '12 slots left',
        action: { label: 'Manage slots', variant: 'neutral', opens: 'activities/lightning-talks/slots' },
    },
    {
        id: 'poetry-spoken-word',
        category: 'draft',
        title: 'Poetry & Spoken Word',
        type: 'Question · 1 prompt',
        status: { label: 'Draft · with Coach', tone: 'neutral' },
        prompt: 'Perform an original piece about home. The Coach is still drafting the prompt.',
        chips: ['Due Fri, Nov 13', '4:00 to answer'],
        slots: { taken: 0, total: 15, label: '15 slots planned' },
        footer: 'You’ll be notified when it’s ready',
        action: { label: 'Waiting on Coach', variant: 'neutral', disabled: true },
    },
    {
        id: 'persuasive-minute',
        category: 'closed',
        title: 'Persuasive Minute',
        type: 'Question · 1 prompt',
        status: { label: 'Closed', tone: 'neutral' },
        prompt: '“Convince us to try one thing this week.” 60 seconds, one clear ask.',
        chips: ['Closed Oct 14', '1:00 to answer'],
        slots: { taken: 10, total: 10, label: '10 of 10 · all submitted', closed: true },
        footer: 'In the Feed · 212 claps',
        action: { label: 'View results', variant: 'neutral', opens: 'feed' },
    },
];