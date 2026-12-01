// FRONTEND ONLY: no backend yet. Every request the Library page will make, in one place.
// While USE_MOCK is true, each function answers from the sample sessions at the bottom of this file
// (archiving lasts until the page is reloaded). The sample dates are built around today.
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change,
// because each function already returns the response body in its final shape.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;

// ---- Shapes --------------------------------------------------------------------
// Session: {
//   id, title, kind: 'solo' | 'live' | 'group', detail, started_at, duration_seconds,
//   group: { id, name, logo_url } | null      (only for kind 'group')
//   attempts: [72, 79]                         (scores, oldest first; the last one is the session score)
//   attempts_left: number | null               (null = unlimited; 0 = the host allows no more)
//   retry_url                                  (where "Try again" / "Rehearse again" / "Retry" opens)
// }
// Only sessions where the user was the speaker are returned. Reviews given as a coach, host or co-host are not.

// ---- Summary -------------------------------------------------------------------

/**
 * GET /api/library →
 * {
 *   stats: { sessions, by_kind: { solo, live, group }, average_score, best: { score, title, started_at }, speaking_seconds },
 *   trend: [{ started_at, score }]          (last 10 sessions, oldest first)
 *   sources: [{ id, kind, label, note, count, average, logo_url }]   (id is 'solo', 'live' or a group id)
 *   archived_count,
 * }
 */
export async function getLibrary() {
    if (USE_MOCK) return mock(summarize(activeSessions()));
    const { data } = await api.get('/api/library');
    return data;
}

// ---- Sessions ------------------------------------------------------------------

/**
 * GET /api/library/sessions?source=&q=&sort=&page=&per_page= → { sessions, total, page, per_page }
 * source: 'all', 'solo', 'live' or a group id. q searches titles and the words said (transcripts).
 * sort: 'newest' | 'oldest' | 'highest' | 'lowest'.
 */
export async function getSessions({ source = 'all', q = '', sort = 'newest', page = 1, perPage = 10 }) {
    if (USE_MOCK) {
        const sessions = sortSessions(filterSessions(activeSessions(), source, q), sort);
        const start = (page - 1) * perPage;
        return mock({
            sessions: sessions.slice(start, start + perPage),
            total: sessions.length,
            page,
            per_page: perPage,
        });
    }
    const { data } = await api.get('/api/library/sessions', {
        params: { source, q, sort, page, per_page: perPage },
    });
    return data;
}

/** GET /api/library/sessions/range?from=&to=&source=&q= (ISO dates) → { sessions } in that range, oldest first. */
export async function getSessionsBetween({ from, to, source = 'all', q = '' }) {
    if (USE_MOCK) {
        const inRange = activeSessions().filter((session) => {
            const time = new Date(session.started_at).getTime();
            return time >= from.getTime() && time < to.getTime();
        });
        return mock({ sessions: sortSessions(filterSessions(inRange, source, q), 'oldest') });
    }
    const { data } = await api.get('/api/library/sessions/range', {
        params: { from: from.toISOString(), to: to.toISOString(), source, q },
    });
    return data;
}

/** POST /api/library/sessions/{id}/archive → { archived: true }. Archived sessions leave every list. */
export async function archiveSession(id) {
    if (USE_MOCK) {
        archivedIds.add(id);
        return mock({ archived: true });
    }
    const { data } = await api.post(`/api/library/sessions/${id}/archive`);
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend does all of this (filtering, sorting, totals) itself.

/** Resolves with a copy of `value` after a short delay, like a real request. */
function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

const archivedIds = new Set();

function activeSessions() {
    return SAMPLE_SESSIONS.filter((session) => !archivedIds.has(session.id));
}

/** The filter id a session belongs to: 'solo', 'live' or its group id. */
function sourceId(session) {
    return session.kind === 'group' ? session.group.id : session.kind;
}

function scoreOf(session) {
    return session.attempts[session.attempts.length - 1];
}

function filterSessions(sessions, source, q) {
    const words = q.trim().toLowerCase();
    return sessions.filter((session) => {
        if (source !== 'all' && sourceId(session) !== source) return false;
        if (!words) return true;
        return `${session.title} ${session.detail}`.toLowerCase().includes(words);
    });
}

function sortSessions(sessions, sort) {
    const byDate = (a, b) => new Date(a.started_at) - new Date(b.started_at);
    const sorters = {
        newest: (a, b) => byDate(b, a),
        oldest: byDate,
        highest: (a, b) => scoreOf(b) - scoreOf(a),
        lowest: (a, b) => scoreOf(a) - scoreOf(b),
    };
    return [...sessions].sort(sorters[sort] ?? sorters.newest);
}

const average = (numbers) =>
    numbers.length ? Math.round(numbers.reduce((sum, value) => sum + value, 0) / numbers.length) : 0;

/** Builds the GET /api/library body from the sessions. */
function summarize(sessions) {
    const newestFirst = sortSessions(sessions, 'newest');
    const best = sortSessions(sessions, 'highest')[0];
    const countOf = (kind) => sessions.filter((session) => session.kind === kind).length;

    const sources = [
        { id: 'solo', kind: 'solo', label: 'Solo practice', note: 'unlimited tries', logo_url: null },
        { id: 'live', kind: 'live', label: 'Live rehearsal', note: 'your part only', logo_url: null },
        ...uniqueGroups(sessions).map((group) => ({
            id: group.id,
            kind: 'group',
            label: group.name,
            note: 'host sets attempts',
            logo_url: group.logo_url,
        })),
    ].map((source) => {
        const own = sessions.filter((session) => sourceId(session) === source.id);
        return { ...source, count: own.length, average: average(own.map(scoreOf)) };
    });

    return {
        stats: {
            sessions: sessions.length,
            by_kind: { solo: countOf('solo'), live: countOf('live'), group: countOf('group') },
            average_score: average(sessions.map(scoreOf)),
            best: best ? { score: scoreOf(best), title: best.title, started_at: best.started_at } : null,
            speaking_seconds: sessions.reduce((sum, session) => sum + session.duration_seconds, 0),
        },
        trend: newestFirst
            .slice(0, 10)
            .reverse()
            .map((session) => ({ started_at: session.started_at, score: scoreOf(session) })),
        sources,
        archived_count: 3 + archivedIds.size,
    };
}

function uniqueGroups(sessions) {
    const groups = new Map();
    sessions.forEach((session) => session.group && groups.set(session.group.id, session.group));
    return [...groups.values()];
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
// FRONTEND ONLY: sample sessions the mock answers with (11 solo, 4 live, 3 group).
// ---------------------------------------------------------------------------

const ACLC = { id: 'aclc-speech-center', name: 'ACLC Speech Center', logo_url: null };

const SAMPLE_SESSIONS = [
    {
        id: 'live-thesis-4',
        title: 'Thesis defense run-through',
        kind: 'live',
        detail: 'Your lobby KHM-4821 · your part: Introduction',
        started_at: at(0, '15:00'),
        duration_seconds: 125,
        group: null,
        attempts: [76],
        attempts_left: null,
        retry_url: '/rehearsal',
    },
    {
        id: 'solo-thesis',
        title: 'Thesis defense run-through',
        kind: 'solo',
        detail: 'Guided · Visual · 14 slides',
        started_at: at(0, '10:30'),
        duration_seconds: 975,
        group: null,
        attempts: [68, 74],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'solo-thesis-qa',
        title: 'Thesis defense Q&A',
        kind: 'solo',
        detail: 'Practice Question · 5 questions',
        started_at: at(-1, '20:00'),
        duration_seconds: 580,
        group: null,
        attempts: [78],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'live-thesis-3',
        title: 'Thesis defense run-through',
        kind: 'live',
        detail: 'Your lobby KHM-4821 · your part: Introduction',
        started_at: at(-2, '15:00'),
        duration_seconds: 130,
        group: null,
        attempts: [74],
        attempts_left: null,
        retry_url: '/rehearsal',
    },
    {
        id: 'solo-elevator',
        title: 'Elevator pitch practice',
        kind: 'solo',
        detail: 'Guided · Memorized · pitch',
        started_at: at(-4, '18:30'),
        duration_seconds: 130,
        group: null,
        attempts: [63, 70, 76],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'group-informative',
        title: 'Informative Speech',
        kind: 'group',
        detail: 'Private group · attempt 2 of 3',
        started_at: at(-5, '14:00'),
        duration_seconds: 260,
        group: ACLC,
        attempts: [72, 79],
        attempts_left: 1,
        retry_url: '/groups/aclc-speech-center/activities',
    },
    {
        id: 'solo-lightning',
        title: 'Lightning talk',
        kind: 'solo',
        detail: 'Guided · Visual · pitch',
        started_at: at(-6, '19:00'),
        duration_seconds: 185,
        group: null,
        attempts: [74, 80],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'live-pitch',
        title: 'Pitch practice',
        kind: 'live',
        detail: 'Your lobby KHM-3307 · your part: Opening',
        started_at: at(-7, '16:00'),
        duration_seconds: 115,
        group: null,
        attempts: [72],
        attempts_left: null,
        retry_url: '/rehearsal',
    },
    {
        id: 'solo-methodology',
        title: 'Methodology Q&A',
        kind: 'solo',
        detail: 'Practice Question · interview',
        started_at: at(-9, '21:00'),
        duration_seconds: 435,
        group: null,
        attempts: [71, 77],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'group-persuasive',
        title: 'Persuasive Speech',
        kind: 'group',
        detail: 'Private group · attempt 3 of 3',
        started_at: at(-12, '13:00'),
        duration_seconds: 275,
        group: ACLC,
        attempts: [64, 68, 71],
        attempts_left: 0,
        retry_url: '/groups/aclc-speech-center/activities',
    },
    {
        id: 'live-thesis-2',
        title: 'Thesis defense run-through',
        kind: 'live',
        detail: 'Your lobby KHM-4821 · your part: Introduction',
        started_at: at(-14, '15:00'),
        duration_seconds: 140,
        group: null,
        attempts: [70],
        attempts_left: null,
        retry_url: '/rehearsal',
    },
    {
        id: 'solo-workshop',
        title: 'Workshop intro',
        kind: 'solo',
        detail: 'Free practice · talk',
        started_at: at(-17, '17:00'),
        duration_seconds: 240,
        group: null,
        attempts: [72],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'solo-job-interview',
        title: 'Job interview practice',
        kind: 'solo',
        detail: 'Practice Question · interview',
        started_at: at(-19, '20:30'),
        duration_seconds: 410,
        group: null,
        attempts: [65, 69],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'solo-sales-call',
        title: 'Sales call rehearsal',
        kind: 'solo',
        detail: 'Guided · Memorized · pitch',
        started_at: at(-21, '18:00'),
        duration_seconds: 200,
        group: null,
        attempts: [66],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'solo-conference',
        title: 'Conference talk',
        kind: 'solo',
        detail: 'Guided · Visual · 10 slides',
        started_at: at(-25, '19:30'),
        duration_seconds: 520,
        group: null,
        attempts: [63],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'solo-self-intro',
        title: 'Self-introduction',
        kind: 'solo',
        detail: 'Free practice · talk',
        started_at: at(-32, '09:00'),
        duration_seconds: 95,
        group: null,
        attempts: [58],
        attempts_left: null,
        retry_url: '/practice',
    },
    {
        id: 'group-introduction',
        title: 'Speech of introduction',
        kind: 'group',
        detail: 'Private group · attempt 1 of 2',
        started_at: at(-38, '13:00'),
        duration_seconds: 180,
        group: ACLC,
        attempts: [74],
        attempts_left: 1,
        retry_url: '/groups/aclc-speech-center/activities',
    },
    {
        id: 'solo-storytelling',
        title: 'Storytelling basics',
        kind: 'solo',
        detail: 'Guided · Memorized · story',
        started_at: at(-45, '20:00'),
        duration_seconds: 210,
        group: null,
        attempts: [61],
        attempts_left: null,
        retry_url: '/practice',
    },
];