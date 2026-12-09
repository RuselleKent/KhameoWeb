// How each activity state looks (pill colour and progress bar colour), and the lines an activity card
// shows. Shared by the Activities page, the Unit page, the activity page and ActivityCard.

import { formatEventTime } from '../../../lib/formatDate';

export const ACTIVITY_STATES = {
    draft: { label: 'Draft', tone: 'neutral', bar: 'bg-line' },
    pending: { label: 'Waiting for approval', tone: 'warning', bar: 'bg-line' },
    scheduled: { label: 'Scheduled', tone: 'info', bar: 'bg-[#3756A6]' },
    open: { label: 'Open', tone: 'success', bar: 'bg-[#4E9F84]' },
    locked: { label: 'Locked', tone: 'warning', bar: 'bg-accent' },
    published: { label: 'Published', tone: 'solid', bar: 'bg-brand' },
    cancelled: { label: 'Cancelled', tone: 'neutral', bar: 'bg-line' },
};

/** "Opens Fri, Dec 4 · 7:00 AM · locks …", "Due …", "Closed …" or "Cancelled". */
export function activityDateLine(activity) {
    if (activity.state === 'draft' || activity.state === 'pending' || activity.state === 'scheduled') {
        return `Opens ${formatEventTime(activity.opens_at)} · locks ${formatEventTime(activity.due_at)}`;
    }
    if (activity.state === 'open') return `Due ${formatEventTime(activity.due_at)}`;
    if (activity.state === 'cancelled') return 'Cancelled';
    return `Closed ${formatEventTime(activity.due_at)}`;
}

/** "Not open yet · 22 members", "14 of 28 submitted", "11 of 12 finalized" or "24 of 28 · results out". */
export function activityProgressText(activity) {
    const { state, expected, submitted, finalized } = activity;
    if (state === 'pending') return `From ${activity.created_by ?? 'a Coach'} · needs a Host`;
    if (state === 'draft') return activity.review_note ? `Sent back: ${activity.review_note}` : 'Not sent yet';
    if (state === 'scheduled') return `Not open yet · ${expected} members`;
    if (state === 'open') return `${submitted} of ${expected} submitted`;
    if (state === 'published') return `${submitted} of ${expected} · results out`;
    if (state === 'cancelled') return `${submitted} of ${expected} submitted before cancelling`;
    return `${finalized} of ${submitted} finalized`;
}

/** The numbers ActivityCard draws its bar from: { done, total }. */
export function activityBar(activity) {
    if (activity.state === 'locked') return { done: activity.finalized, total: activity.submitted };
    return { done: activity.submitted, total: activity.expected };
}
