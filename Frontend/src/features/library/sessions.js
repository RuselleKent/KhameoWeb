// FRONTEND ONLY: no backend yet. How a Library session looks and where its buttons go, shared by every view.

import { Mic, Users } from 'lucide-react';

/** One entry per session kind. Group sessions show the group's logo and name instead of an icon and label. */
export const SESSION_KINDS = {
    solo: {
        label: 'Solo practice',
        icon: Mic,
        badge: 'bg-brand-dark text-white',
        text: 'text-brand',
        retry: 'Try again',
    },
    live: {
        label: 'Live rehearsal',
        icon: Users,
        badge: 'bg-accent text-white',
        text: 'text-[#C25E1F]',
        retry: 'Rehearse again',
    },
    group: {
        label: 'Group',
        icon: null,
        badge: '',
        text: 'text-brand-dark',
        retry: 'Retry',
    },
};

export function kindOf(session) {
    return SESSION_KINDS[session.kind] ?? SESSION_KINDS.solo;
}

/** "Solo practice", "Live rehearsal" or the group's name. */
export function sourceLabel(session) {
    return session.kind === 'group' ? session.group.name : kindOf(session).label;
}

/** The latest attempt's score: the session's score. */
export function scoreOf(session) {
    return session.attempts[session.attempts.length - 1];
}

/** Points gained from the first attempt to the latest, or null with one attempt. */
export function changeOf(session) {
    if (session.attempts.length < 2) return null;
    return scoreOf(session) - session.attempts[0];
}

/** Text colour for a score: green from 75, orange from 65, red below. */
export function scoreColor(score) {
    if (score >= 75) return 'text-brand';
    if (score >= 65) return 'text-[#C25E1F]';
    return 'text-danger';
}

/** The retry button: its label, and whether it can be used. */
export function retryOf(session) {
    if (session.attempts_left === 0) return { label: 'No attempts left', locked: true };
    if (session.attempts_left != null) return { label: `Retry · ${session.attempts_left} left`, locked: false };
    return { label: kindOf(session).retry, locked: false };
}

// The session report isn't built yet: these open its placeholder page (see router.jsx).
export const reportUrl = (session) => `/library/${session.id}`;
export const transcriptUrl = (session) => `/library/${session.id}?tab=transcript`;
export const listenUrl = (session) => `/library/${session.id}?tab=listen`;
export const compareUrl = (session) => `/library/${session.id}?tab=compare`;