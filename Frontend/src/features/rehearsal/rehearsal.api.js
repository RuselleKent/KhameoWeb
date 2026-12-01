// FRONTEND ONLY: no backend yet. Every request the Live Rehearsal pages will make, in one place.
// While USE_MOCK is true, each function answers from the sample sessions at the bottom of this file
// (changes last until the page is reloaded). The sample dates are built around today.
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change,
// because each function already returns the response body in its final shape.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;

// ---- Shapes --------------------------------------------------------------------
// Person:  { id, name, avatar_url }
// Part:    { id, title, seconds, speaker: Person | null }
// Member:  Person + { role: 'host' | 'member', status: 'joined' | 'invited', mic: 'ready' | 'testing' | 'untested',
//                     part_id | null, is_you }
// Session: { id, title, starts_at, lobby_code, lobby_status: 'open' | 'scheduled', is_host, where,
//            parts: [Part], members: [Member], invites_sent }
// Lobby:   Session + { waiting: [{ id, name, email, via: 'email' | 'code', on_invite_list, asked_at }],
//                      settings: { listeners_allowed, listeners_see_transcript, members_swap_parts } }

// ---- Live Rehearsal home -------------------------------------------------------

/**
 * GET /api/rehearsals/home →
 * { next_up: Session | null, scheduled: [Session], more_this_week, past: [{ id, title, started_at, score, report_url, new_attempt_url }] }
 */
export async function getRehearsalHome() {
    if (USE_MOCK) {
        const [nextUp, ...scheduled] = Object.values(sessions);
        return mock({ next_up: nextUp, scheduled, more_this_week: 3, past: SAMPLE_HISTORY.slice(0, 3) });
    }
    const { data } = await api.get('/api/rehearsals/home');
    return data;
}

// ---- Join with code ------------------------------------------------------------

/**
 * GET /api/rehearsals/lookup?code= → { id, title, starts_at, group_name, active }
 * `active` is false once the session ended or the code was replaced. 404 when no session has the code.
 */
export async function lookupRehearsalCode(code) {
    if (USE_MOCK) {
        const session = Object.values(sessions).find((item) => item.lobby_code === code);
        if (session) {
            return mock({
                id: session.id,
                title: session.title,
                starts_at: session.starts_at,
                group_name: null,
                active: true,
            });
        }
        if (code === ENDED_CODE.code) return mock(ENDED_CODE.session);
        return mockNotFound();
    }
    const { data } = await api.get('/api/rehearsals/lookup', { params: { code } });
    return data;
}

/** POST /api/rehearsals/join { code, recording_acknowledged: true } → { session_id }. 404 / 410 when not joinable. */
export async function joinRehearsal(code) {
    if (USE_MOCK) {
        const session = Object.values(sessions).find((item) => item.lobby_code === code);
        return session ? mock({ session_id: session.id }) : mockNotFound();
    }
    const { data } = await api.post('/api/rehearsals/join', { code, recording_acknowledged: true });
    return data;
}

// ---- New rehearsal -------------------------------------------------------------

/** GET /api/rehearsals/templates → { templates: [{ id, title, detail }] } */
export async function getTemplates() {
    if (USE_MOCK) return mock({ templates: SAMPLE_TEMPLATES });
    const { data } = await api.get('/api/rehearsals/templates');
    return data;
}

// ---- History -------------------------------------------------------------------

/**
 * GET /api/rehearsals/history →
 * { sessions: [{ id, title, started_at, mode, duration_seconds, speakers, speakers_total, score, report_url, new_attempt_url }],
 *   insight, upcoming: [Session] }   (newest first; `insight` is one sentence from the reports)
 */
export async function getHistory() {
    if (USE_MOCK) {
        const upcoming = Object.values(sessions).filter((session) => session.lobby_status === 'scheduled');
        return mock({ sessions: SAMPLE_HISTORY, insight: 'Your Introduction is now on time in most runs.', upcoming });
    }
    const { data } = await api.get('/api/rehearsals/history');
    return data;
}

// ---- Lobby (host) --------------------------------------------------------------
// Every lobby change answers with the whole updated Lobby, so the page just replaces what it shows.

/** GET /api/rehearsals/{id}/lobby → Lobby */
export async function getLobby(id) {
    if (USE_MOCK) return sessions[id] ? mock(sessions[id]) : mockNotFound();
    const { data } = await api.get(`/api/rehearsals/${id}/lobby`);
    return data;
}

/** PATCH /api/rehearsals/{id}/parts/{partId} { speaker_id } → Lobby (speaker_id null leaves it unassigned) */
export async function assignPart(id, partId, speakerId) {
    if (USE_MOCK) {
        return change(id, (session) => {
            const part = session.parts.find((item) => item.id === partId);
            const speaker = session.members.find((member) => member.id === speakerId) ?? null;
            part.speaker = speaker && personOf(speaker);
            syncMemberParts(session);
        });
    }
    const { data } = await api.patch(`/api/rehearsals/${id}/parts/${partId}`, { speaker_id: speakerId });
    return data;
}

/** POST /api/rehearsals/{id}/parts/auto-assign → Lobby (one part each, in member order) */
export async function autoAssignParts(id) {
    if (USE_MOCK) {
        return change(id, (session) => {
            session.parts.forEach((part, index) => {
                const member = session.members[index % session.members.length];
                part.speaker = personOf(member);
            });
            syncMemberParts(session);
        });
    }
    const { data } = await api.post(`/api/rehearsals/${id}/parts/auto-assign`);
    return data;
}

/** PUT /api/rehearsals/{id}/parts/order { part_ids } → Lobby */
export async function reorderParts(id, partIds) {
    if (USE_MOCK) {
        return change(id, (session) => {
            session.parts = partIds.map((partId) => session.parts.find((part) => part.id === partId));
        });
    }
    const { data } = await api.put(`/api/rehearsals/${id}/parts/order`, { part_ids: partIds });
    return data;
}

/** POST /api/rehearsals/{id}/code → Lobby with a new lobby_code (the old one stops working) */
export async function newLobbyCode(id) {
    if (USE_MOCK) {
        return change(id, (session) => {
            session.lobby_code = `KHM-${Math.floor(1000 + Math.random() * 9000)}`;
        });
    }
    const { data } = await api.post(`/api/rehearsals/${id}/code`);
    return data;
}

/** POST /api/rehearsals/{id}/invites { email } → Lobby. 422: errors.email */
export async function inviteByEmail(id, email) {
    if (USE_MOCK) {
        return change(id, (session) => {
            const name = email.split('@')[0];
            session.members.push({
                id: `invite-${Date.now()}`,
                name,
                avatar_url: null,
                role: 'member',
                status: 'invited',
                mic: 'untested',
                part_id: null,
                is_you: false,
            });
            session.invites_sent = true;
        });
    }
    const { data } = await api.post(`/api/rehearsals/${id}/invites`, { email });
    return data;
}

/** POST /api/rehearsals/{id}/members/{memberId}/remind → { reminded: true } */
export async function remindMember(id, memberId) {
    if (USE_MOCK) return mock({ reminded: true });
    const { data } = await api.post(`/api/rehearsals/${id}/members/${memberId}/remind`);
    return data;
}

/** POST /api/rehearsals/{id}/waiting/{guestId}/admit → Lobby (the guest joins as a listener) */
export async function admitGuest(id, guestId) {
    if (USE_MOCK) {
        return change(id, (session) => {
            const guest = session.waiting.find((item) => item.id === guestId);
            session.waiting = session.waiting.filter((item) => item.id !== guestId);
            const invited = session.members.find((member) => member.name === guest.name);
            if (invited) invited.status = 'joined';
            else {
                session.members.push({
                    id: guest.id,
                    name: guest.name ?? guest.email,
                    avatar_url: null,
                    role: 'member',
                    status: 'joined',
                    mic: 'untested',
                    part_id: null,
                    is_you: false,
                });
            }
        });
    }
    const { data } = await api.post(`/api/rehearsals/${id}/waiting/${guestId}/admit`);
    return data;
}

/** DELETE /api/rehearsals/{id}/waiting/{guestId} → Lobby */
export async function declineGuest(id, guestId) {
    if (USE_MOCK) {
        return change(id, (session) => {
            session.waiting = session.waiting.filter((item) => item.id !== guestId);
        });
    }
    const { data } = await api.delete(`/api/rehearsals/${id}/waiting/${guestId}`);
    return data;
}

/** PATCH /api/rehearsals/{id}/settings { …settings } → Lobby */
export async function updateLobbySettings(id, settings) {
    if (USE_MOCK) {
        return change(id, (session) => {
            session.settings = { ...session.settings, ...settings };
        });
    }
    const { data } = await api.patch(`/api/rehearsals/${id}/settings`, settings);
    return data;
}

// ---- Mic test ------------------------------------------------------------------

/** GET /api/rehearsals/{id}/mic-status → { title, members: [{ id, name, status: 'ready' | 'testing' | 'untested' | 'not_joined' }] } */
export async function getMicStatus(id) {
    if (USE_MOCK) {
        const session = sessions[id];
        if (!session) return mockNotFound();
        const members = session.members.map((member) => ({
            id: member.id,
            name: member.name,
            status: member.status === 'invited' ? 'not_joined' : member.mic,
        }));
        return mock({ title: session.title, members });
    }
    const { data } = await api.get(`/api/rehearsals/${id}/mic-status`);
    return data;
}

/** POST /api/rehearsals/{id}/mic-ready { device_label } → { ready: true } */
export async function setMicReady(id, deviceLabel) {
    if (USE_MOCK) {
        const you = sessions[id]?.members.find((member) => member.is_you);
        if (you) you.mic = 'ready';
        return mock({ ready: true });
    }
    const { data } = await api.post(`/api/rehearsals/${id}/mic-ready`, { device_label: deviceLabel });
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps this state itself.

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

function mockNotFound() {
    return new Promise((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('Not found'), { response: { status: 404 } })), MOCK_DELAY_MS),
    );
}

/** Applies `update` to the stored session and answers with the whole lobby. */
function change(id, update) {
    const session = sessions[id];
    if (!session) return mockNotFound();
    update(session);
    return mock(session);
}

function personOf(member) {
    return { id: member.id, name: member.name, avatar_url: member.avatar_url };
}

/** Keeps each member's part_id in step with the parts' speakers. */
function syncMemberParts(session) {
    session.members.forEach((member) => {
        member.part_id = session.parts.find((part) => part.speaker?.id === member.id)?.id ?? null;
    });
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
// FRONTEND ONLY: sample data. Try the code KHM-4821 (lobby open) or OMM-7300 (session over).
// ---------------------------------------------------------------------------

const person = (id, name) => ({ id, name, avatar_url: null });
const JANE = person('jane', 'Jane Cruz');
const CARLO = person('carlo', 'Carlo Tan');
const BEA = person('bea', 'Bea Lim');
const ANA = person('ana', 'Ana Reyes');
const JOEL = person('joel', 'Joel Mercado');
const DAN = person('dan', 'Dan Cruz');

const member = (who, fields) => ({ ...who, role: 'member', part_id: null, is_you: false, ...fields });

const sessions = {
    'thesis-run-through': {
        id: 'thesis-run-through',
        title: 'Thesis defense run-through',
        starts_at: at(0, '15:00'),
        lobby_code: 'KHM-4821',
        lobby_status: 'open',
        is_host: true,
        where: 'Your lobby',
        invites_sent: true,
        parts: [
            { id: 'intro', title: 'Introduction', seconds: 120, speaker: JANE },
            { id: 'problem', title: 'Problem and objectives', seconds: 180, speaker: CARLO },
            { id: 'methods', title: 'Methods', seconds: 240, speaker: BEA },
            { id: 'results', title: 'Results', seconds: 240, speaker: null },
            { id: 'conclusion', title: 'Conclusion', seconds: 180, speaker: JOEL },
        ],
        members: [
            member(JANE, { role: 'host', status: 'joined', mic: 'ready', part_id: 'intro', is_you: true }),
            member(CARLO, { status: 'joined', mic: 'testing', part_id: 'problem' }),
            member(BEA, { status: 'joined', mic: 'ready', part_id: 'methods' }),
            member(ANA, { status: 'joined', mic: 'untested' }),
            member(JOEL, { status: 'invited', mic: 'untested', part_id: 'conclusion' }),
            member(DAN, { status: 'invited', mic: 'untested' }),
        ],
        waiting: [
            {
                id: 'guest-dan',
                name: 'Dan Cruz',
                email: 'dan.cruz@aclc.edu.ph',
                via: 'email',
                on_invite_list: true,
                asked_at: at(0, '14:58'),
            },
            {
                id: 'guest-paolo',
                name: null,
                email: 'paolo.cruz@aclc.edu.ph',
                via: 'code',
                on_invite_list: false,
                asked_at: at(0, '14:59'),
            },
        ],
        settings: { listeners_allowed: true, listeners_see_transcript: true, members_swap_parts: false },
    },
    'thesis-run-through-2': {
        id: 'thesis-run-through-2',
        title: 'Thesis defense run-through #2',
        starts_at: at(8, '14:00'),
        lobby_code: 'KHM-5190',
        lobby_status: 'scheduled',
        is_host: true,
        where: 'Your lobby',
        invites_sent: false,
        parts: [
            { id: 'intro', title: 'Introduction', seconds: 120, speaker: null },
            { id: 'problem', title: 'Problem and objectives', seconds: 180, speaker: null },
            { id: 'methods', title: 'Methods', seconds: 240, speaker: null },
            { id: 'results', title: 'Results', seconds: 240, speaker: null },
            { id: 'conclusion', title: 'Conclusion', seconds: 180, speaker: null },
        ],
        members: [member(JANE, { role: 'host', status: 'joined', mic: 'untested', is_you: true })],
        waiting: [],
        settings: { listeners_allowed: true, listeners_see_transcript: true, members_swap_parts: false },
    },
};

const ENDED_CODE = {
    code: 'OMM-7300',
    session: {
        id: 'storytelling-night',
        title: 'Storytelling Night',
        starts_at: at(-2, '19:00'),
        group_name: 'Open Mic Mondays',
        active: false,
    },
};

const SAMPLE_TEMPLATES = [
    { id: 'thesis-defense', title: 'Thesis defense', detail: '5 parts · 16 min' },
    { id: 'group-pitch', title: 'Group pitch', detail: '5 parts · 10 min' },
    { id: 'class-report', title: 'Class report', detail: '3 parts · 9 min' },
    { id: 'panel-qa', title: 'Panel Q&A practice', detail: '8 questions · Spontaneous' },
];

// Ids match the Library's sessions, so "View report" opens the same report.
// new_attempt_url: "Start new attempt" opens the mic test of a fresh lobby the backend makes from the old one
// (the mock reuses today's lobby).
const SAMPLE_HISTORY = [
    {
        id: 'live-thesis-3',
        title: 'Thesis defense run-through',
        started_at: at(-2, '15:00'),
        mode: 'Guided · Visual',
        duration_seconds: 1000,
        speakers: 5,
        speakers_total: 5,
        score: 74,
        new_attempt_url: '/rehearsal/thesis-run-through/mic-test',
        report_url: '/library/live-thesis-3',
    },
    {
        id: 'live-pitch',
        title: 'Pitch practice',
        started_at: at(-7, '16:00'),
        mode: 'Spontaneous',
        duration_seconds: 725,
        speakers: 4,
        speakers_total: 4,
        score: 72,
        new_attempt_url: '/rehearsal/thesis-run-through/mic-test',
        report_url: '/library/live-pitch',
    },
    {
        id: 'live-thesis-2',
        title: 'Thesis defense run-through',
        started_at: at(-14, '15:00'),
        mode: 'Guided · Memorized',
        duration_seconds: 1030,
        speakers: 5,
        speakers_total: 5,
        score: 70,
        new_attempt_url: '/rehearsal/thesis-run-through/mic-test',
        report_url: '/library/live-thesis-2',
    },
    {
        id: 'live-thesis-1',
        title: 'Thesis defense run-through',
        started_at: at(-21, '15:00'),
        mode: 'Guided · Visual',
        duration_seconds: 930,
        speakers: 4,
        speakers_total: 5,
        score: 66,
        new_attempt_url: '/rehearsal/thesis-run-through/mic-test',
        report_url: '/library/live-thesis-1',
    },
];