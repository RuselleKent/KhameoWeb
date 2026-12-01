// Every request the Home page makes, in one place.
// While USE_MOCK is true, each function answers from the sample data at the bottom of this file.
// The sample dates are built around today, so the page always looks current.
// Set USE_MOCK to false once the Laravel endpoints exist: the page doesn't change,
// because each function already returns the response body in its final shape.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;

// ---- Dashboard -----------------------------------------------------------------

/**
 * GET /api/home →
 * {
 *   next_up: { title, starts_at, lobby_code, is_host, parts_assigned, parts_total } | null,
 *   stats: { due_this_week, streak_days, best_streak, average_score, average_change, minutes_this_week },
 *   groups: [{ id, name, privacy, role, member_count, note }],
 *   health: { score, change, since, weakest_pillar },
 *   pillars: [{ name, score, change }],
 * }
 * Scores are 0–100. `change` is the difference since `since` (or last week for the average).
 */
export async function getHome() {
    if (USE_MOCK) return mock(SAMPLE_HOME);
    const { data } = await api.get('/api/home');
    return data;
}

// ---- Activities and events -----------------------------------------------------
// Event shape: { id, title, kind, detail, starts_at, where, status, score, url }
// kind: 'live' | 'solo' | 'group' | 'past'. status: a key of EVENT_STATUS in eventStatus.js.
// `score` is only set on past sessions. `url` is where its button or row opens.

/** GET /api/home/upcoming?limit= → { events } (from now on, soonest first). */
export async function getUpcomingEvents(limit = 20) {
    if (USE_MOCK) {
        const now = Date.now();
        const events = SAMPLE_EVENTS.filter((event) => new Date(event.starts_at).getTime() >= startOfToday(now));
        return mock({ events: events.slice(0, limit) });
    }
    const { data } = await api.get('/api/home/upcoming', { params: { limit } });
    return data;
}

/** GET /api/home/events?from=&to= (ISO dates) → { events } in that range, past sessions included. */
export async function getEvents(from, to) {
    if (USE_MOCK) {
        const events = SAMPLE_EVENTS.filter((event) => {
            const time = new Date(event.starts_at).getTime();
            return time >= from.getTime() && time < to.getTime();
        });
        return mock({ events });
    }
    const { data } = await api.get('/api/home/events', {
        params: { from: from.toISOString(), to: to.toISOString() },
    });
    return data;
}

// ---- Mock helpers --------------------------------------------------------------

/** Resolves with a copy of `value` after a short delay, like a real request. */
function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

function startOfToday(now) {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
}

/** ISO time `days` from today at "HH:MM" local time (negative days are in the past). */
function at(days, hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString();
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample data the mock answers with. Replace by turning USE_MOCK off.
// Group ids match the Groups pages, so "Open dashboard" and "Open" land on real screens.
// ---------------------------------------------------------------------------

const SAMPLE_HOME = {
    next_up: {
        title: 'Thesis defense run-through',
        starts_at: at(0, '15:00'),
        lobby_code: 'KHM-4821',
        is_host: true,
        parts_assigned: 4,
        parts_total: 5,
    },
    stats: {
        due_this_week: 3,
        streak_days: 5,
        best_streak: '5 sessions a week',
        average_score: 76,
        average_change: 4,
        minutes_this_week: 52,
    },
    groups: [
        {
            id: 'aclc-speech-center',
            name: 'ACLC Speech Center',
            privacy: 'Private',
            role: 'Primary Host',
            member_count: 28,
            note: '3 join requests',
        },
        {
            id: 'open-mic-mondays',
            name: 'Open Mic Mondays',
            privacy: 'Public',
            role: 'Member',
            member_count: 248,
            note: 'Storytelling Night due soon',
        },
    ],
    health: { score: 76, change: 6, since: at(-14, '09:00'), weakest_pillar: 'Engagement' },
    pillars: [
        { name: 'Content', score: 76, change: 4 },
        { name: 'Delivery', score: 78, change: 2 },
        { name: 'Structure', score: 70, change: 1 },
        { name: 'Engagement', score: 64, change: -1 },
    ],
};

const SAMPLE_EVENTS = [
    // Past sessions (only shown on the Month view, with their score).
    {
        id: 'past-1',
        title: 'Thesis defense run-through',
        kind: 'past',
        detail: 'Live rehearsal',
        starts_at: at(-14, '15:00'),
        where: 'Your lobby',
        status: 'done',
        score: 70,
        url: '/analytics',
    },
    {
        id: 'past-2',
        title: 'Pitch practice',
        kind: 'past',
        detail: 'Solo practice',
        starts_at: at(-7, '19:00'),
        where: 'Solo',
        status: 'done',
        score: 72,
        url: '/analytics',
    },
    {
        id: 'past-3',
        title: 'Thesis defense run-through',
        kind: 'past',
        detail: 'Live rehearsal',
        starts_at: at(-2, '15:00'),
        where: 'Your lobby',
        status: 'done',
        score: 74,
        url: '/analytics',
    },
    // Upcoming.
    {
        id: 'thesis-run-through',
        title: 'Thesis defense run-through',
        kind: 'live',
        detail: 'Live rehearsal · you host',
        starts_at: at(0, '15:00'),
        where: 'Your lobby · KHM-4821',
        status: 'live_today',
        url: '/rehearsal',
    },
    {
        id: 'elevator-pitch',
        title: 'Elevator pitch practice',
        kind: 'solo',
        detail: 'Solo practice',
        starts_at: at(0, '17:00'),
        where: 'Solo',
        status: 'scheduled',
        url: '/practice',
    },
    {
        id: 'solution-pitch',
        title: 'Solution pitch',
        kind: 'group',
        detail: 'Group activity',
        starts_at: at(2, '23:59'),
        where: 'ACLC Communication Arts',
        status: 'due_soon',
        url: '/groups/aclc-communication-arts/activities/solution-pitch',
    },
    {
        id: 'practice-question-round',
        title: 'Practice question round',
        kind: 'group',
        detail: 'Group activity',
        starts_at: at(3, '16:00'),
        where: 'ACLC Communication Arts',
        status: 'confirmed',
        url: '/groups/aclc-communication-arts/activities/practice-question-round',
    },
    {
        id: 'persuasive-outline',
        title: 'Persuasive outline',
        kind: 'group',
        detail: 'Group activity',
        starts_at: at(3, '23:59'),
        where: 'ACLC Communication Arts',
        status: 'due_soon',
        url: '/groups/aclc-communication-arts/activities/persuasive-outline',
    },
    {
        id: 'job-interview',
        title: 'Job interview practice',
        kind: 'solo',
        detail: 'Solo practice',
        starts_at: at(4, '14:00'),
        where: 'Solo',
        status: 'scheduled',
        url: '/practice',
    },
    {
        id: 'storytelling-night',
        title: 'Storytelling Night',
        kind: 'group',
        detail: 'Group activity · slot #7',
        starts_at: at(4, '19:30'),
        where: 'Open Mic Mondays',
        status: 'joined',
        url: '/groups/open-mic-mondays',
    },
    {
        id: 'final-speech',
        title: 'Final speech',
        kind: 'group',
        detail: 'Group activity',
        starts_at: at(5, '23:59'),
        where: 'ACLC Communication Arts',
        status: 'not_started',
        url: '/groups/aclc-communication-arts/activities',
    },
    {
        id: 'thesis-run-through-2',
        title: 'Thesis run-through #2',
        kind: 'live',
        detail: 'Live rehearsal · speaking order not set',
        starts_at: at(8, '14:00'),
        where: 'Your lobby',
        status: 'needs_setup',
        url: '/rehearsal',
    },
];