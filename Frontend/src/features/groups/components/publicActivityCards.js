// Turns a public-group activity from the API (public.api.js) into what MemberActivityCard draws, for each role:
// the status pill, the prompt, detail chips, the slots bar, the footer line and the button.

import { formatShortDay } from '../../home/dates';
import { formatSeconds } from './timeAgo';

/** "Due Thu, Oct 30", "1:00 each", "15s think time". */
function chips(activity) {
    const list = [];
    if (activity.state === 'published' || activity.state === 'locked') list.push(`Closed ${formatShortDay(activity.due_at)}`);
    else list.push(`Due ${formatShortDay(activity.due_at)}`);
    list.push(
        activity.questions.length > 1
            ? `${formatSeconds(activity.answer_seconds)} each`
            : `${formatSeconds(activity.answer_seconds)} to answer`,
    );
    if (activity.think_seconds) list.push(`${activity.think_seconds}s think time`);
    return list;
}

function prompt(activity) {
    if (activity.questions.length > 1) return `${activity.questions.length} questions, one at a time: ${activity.questions.join(' · ')}`;
    return activity.questions[0] ? `“${activity.questions[0]}”` : null;
}

function slotsBar(activity) {
    const closed = activity.state === 'published' || activity.state === 'locked';
    let label = `${activity.taken} of ${activity.slot_count} joined`;
    if (activity.state === 'pending' || activity.state === 'draft') label = `${activity.slot_count} slots planned`;
    else if (activity.waitlist) label = `${activity.taken} of ${activity.slot_count} · ${activity.waitlist} waitlist`;
    else if (closed) label = `${activity.taken} of ${activity.slot_count} · ${activity.submitted} submitted`;
    return { taken: activity.taken, total: activity.slot_count, label, closed };
}

/** The card for the Primary Host and Co-Hosts (Activities tab). `category` is the filter it belongs to. */
export function hostCard(activity, base) {
    const card = { ...activity, prompt: prompt(activity), chips: chips(activity), slots: slotsBar(activity) };

    switch (activity.state) {
        case 'pending':
            return {
                ...card,
                category: 'publishing',
                status: { label: 'Ready to publish', tone: 'warning' },
                footer: `From ${activity.created_by ?? 'your Coach'}`,
                action: { label: 'Review and publish', variant: 'primary', to: `${base}/activities/${activity.id}/review` },
            };
        case 'draft':
            return {
                ...card,
                category: 'draft',
                status: { label: activity.mine ? 'Draft' : 'Draft · with Coach', tone: 'neutral' },
                footer: activity.review_note ? `Sent back: ${activity.review_note}` : 'Not sent for publishing yet',
                action: activity.mine
                    ? { label: 'Continue editing', variant: 'primary', to: `${base}/activities/${activity.id}/edit` }
                    : { label: 'Waiting on Coach', variant: 'neutral', disabled: true },
            };
        case 'open':
            return {
                ...card,
                category: 'open',
                status: activity.taken >= activity.slot_count ? { label: 'Open · slots full', tone: 'danger' } : { label: 'Open', tone: 'success' },
                footer: `${activity.submitted} submitted · ${activity.no_attempt} no attempt`,
                action: { label: 'Manage slots', variant: activity.waitlist ? 'primary' : 'neutral', to: `${base}/activities/${activity.id}/slots` },
            };
        case 'locked':
            return {
                ...card,
                category: 'closed',
                status: { label: 'Closed · ready for the Feed', tone: 'warning' },
                footer: `${activity.submitted} submitted · ${activity.feedback_given} feedback given`,
                action: { label: 'Post to Feed', variant: 'primary', to: `${base}/activities/${activity.id}/slots` },
            };
        default:
            return {
                ...card,
                category: 'closed',
                status: { label: 'In the Feed', tone: 'neutral' },
                footer: `${activity.claps} claps`,
                action: { label: 'View results', variant: 'neutral', to: `${base}/feed?activity=${activity.id}` },
            };
    }
}

/** The card for the Coach (their own activities). */
export function coachCard(activity, base) {
    const card = { ...activity, prompt: prompt(activity), chips: chips(activity), slots: slotsBar(activity) };
    const toGive = activity.submitted - activity.feedback_given;

    switch (activity.state) {
        case 'pending':
            return {
                ...card,
                status: { label: 'Waiting to be published', tone: 'neutral' },
                footer: 'A Host or Co-Host publishes it',
                action: { label: 'Edit', variant: 'neutral', to: `${base}/activities/${activity.id}/edit` },
            };
        case 'draft':
            return {
                ...card,
                status: { label: activity.review_note ? 'Sent back' : 'Draft', tone: activity.review_note ? 'warning' : 'neutral' },
                footer: activity.review_note ? `“${activity.review_note}”` : 'Finish it to send it for publishing',
                action: { label: 'Continue editing', variant: 'primary', to: `${base}/activities/${activity.id}/edit` },
            };
        case 'open':
        case 'locked':
            return {
                ...card,
                status: toGive > 0 ? { label: `${activity.state === 'open' ? 'Open' : 'Closed'} · ${toGive} need feedback`, tone: 'warning' } : { label: activity.state === 'open' ? 'Open' : 'Closed', tone: 'success' },
                footer: `${activity.submitted} of ${activity.taken} submitted`,
                action: { label: toGive > 0 ? 'Give feedback' : 'View', variant: toGive > 0 ? 'primary' : 'neutral', to: `${base}?activity=${activity.id}` },
            };
        default:
            return {
                ...card,
                status: { label: 'In the Feed', tone: 'neutral' },
                footer: `${activity.feedback_given} feedback given · ${activity.claps} claps`,
                action: { label: 'View in Feed', variant: 'neutral', to: `${base}/feed?activity=${activity.id}` },
            };
    }
}

/** The card for a Member: join, open your slot, wait, or get notified. `action.kind` says what the button does. */
export function memberCard(activity, base) {
    const card = { ...activity, prompt: prompt(activity), chips: chips(activity), slots: slotsBar(activity) };
    const { my } = activity;

    if (activity.state === 'scheduled') {
        return {
            ...card,
            prompt: 'The prompt is shown to members who join once it opens.',
            status: { label: `Opens ${formatShortDay(activity.opens_at)}`, tone: 'neutral' },
            footer: my.watching ? 'We’ll let you know when it opens' : 'Slots open when it’s published',
            action: my.watching ? { label: 'Notifying you', variant: 'neutral', kind: 'unwatch' } : { label: 'Notify me', kind: 'watch' },
        };
    }

    if (activity.state === 'published' || activity.state === 'locked') {
        return {
            ...card,
            status: my.submission_id ? { label: activity.state === 'published' ? 'In the Feed' : 'Submitted', tone: 'success' } : { label: 'Closed', tone: 'neutral' },
            footer: my.slot_number ? `Slot #${my.slot_number}` : 'You didn’t take a slot',
            action: my.submission_id
                ? { label: 'View', variant: 'neutral', to: `${base}/submissions/${my.submission_id}` }
                : { label: 'Closed', variant: 'neutral', disabled: true },
        };
    }

    if (my.submission_id) {
        return {
            ...card,
            status: { label: `Submitted · Slot #${my.slot_number}`, tone: 'success' },
            footer: 'Your take goes to the Feed when the hosts publish it',
            action: { label: 'View', variant: 'neutral', to: `${base}/submissions/${my.submission_id}` },
        };
    }

    if (my.slot_number) {
        return {
            ...card,
            status: { label: `Joined · Slot #${my.slot_number}`, tone: 'success' },
            footer: my.attempts_used ? `${my.attempts_used} of ${activity.attempts} attempts used` : 'You’re in. Record from Khameo’s recorder.',
            action: { label: 'Give slot back', variant: 'neutral', kind: 'leave' },
        };
    }

    if (my.waiting_position) {
        return {
            ...card,
            status: { label: `Waitlist · #${my.waiting_position}`, tone: 'warning' },
            footer: 'You get a slot if one frees up',
            action: { label: 'Leave waitlist', variant: 'neutral', kind: 'leave' },
        };
    }

    const full = activity.taken >= activity.slot_count;
    return {
        ...card,
        status: full ? { label: 'Slots full', tone: 'danger' } : { label: 'Open', tone: 'info' },
        footer: full ? (activity.waitlist_enabled ? 'Join the waitlist for a freed slot' : 'Every slot is taken') : `${activity.slot_count - activity.taken} slots left`,
        action: full && !activity.waitlist_enabled ? { label: 'Full', variant: 'neutral', disabled: true } : { label: full ? 'Join waitlist' : 'Join activity', variant: 'primary', kind: 'join' },
    };
}
