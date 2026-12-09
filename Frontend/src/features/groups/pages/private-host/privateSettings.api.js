// FRONTEND ONLY: no backend yet. Every request the private group's History & settings pages make
// (Welcome screen, Access and community, Danger zone, All history), in one place.
// While USE_MOCK is true, each function answers from the sample data at the bottom (changes last until reload).
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change.

import api from '../../../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;

// ---- Settings menu -------------------------------------------------------------

/** GET /api/groups/{id}/settings/summary → { profile_updated_at, welcome_updated_at, access_updated_at, history_count } */
export async function getSettingsSummary(groupId) {
    if (USE_MOCK) return mock(storeFor(groupId).summary);
    const { data } = await api.get(`/api/groups/${groupId}/settings/summary`);
    return data;
}

// ---- Welcome screen ------------------------------------------------------------

/**
 * GET /api/groups/{id}/welcome →
 * { enabled, title, message, rules: [{ id, text }], mustAgree, reagreeOnChange, updated_at }
 */
export async function getWelcomeScreen(groupId) {
    if (USE_MOCK) return mock(storeFor(groupId).welcome);
    const { data } = await api.get(`/api/groups/${groupId}/welcome`);
    return data;
}

/** PUT /api/groups/{id}/welcome { …same fields } → the saved welcome screen. 422: errors.title, errors.rules */
export async function saveWelcomeScreen(groupId, welcome) {
    if (USE_MOCK) {
        const store = storeFor(groupId);
        store.welcome = { ...welcome, updated_at: new Date().toISOString() };
        store.summary.welcome_updated_at = store.welcome.updated_at;
        return mock(store.welcome);
    }
    const { data } = await api.put(`/api/groups/${groupId}/welcome`, welcome);
    return data;
}

// ---- Access and community ------------------------------------------------------

/**
 * GET /api/groups/{id}/access →
 * { staff_link: { url, active }, joining: 'approval' | 'open',
 *   rules: { unit_links_need_approval, invite_by_account, members_see_list } }
 */
export async function getAccess(groupId) {
    if (USE_MOCK) return mock(storeFor(groupId).access);
    const { data } = await api.get(`/api/groups/${groupId}/access`);
    return data;
}

/** POST /api/groups/{id}/staff-link → access with a new staff link (the old one stops working) */
export async function replaceStaffLink(groupId) {
    if (USE_MOCK) {
        return changeAccess(groupId, (access) => {
            access.staff_link = {
                url: `khameo.app/join/AC-${Math.floor(1000 + Math.random() * 9000)}-STAFF`,
                active: true,
            };
        });
    }
    const { data } = await api.post(`/api/groups/${groupId}/staff-link`);
    return data;
}

/** PATCH /api/groups/{id}/staff-link { active } → access (turn the staff link off or back on) */
export async function setStaffLinkActive(groupId, active) {
    if (USE_MOCK) {
        return changeAccess(groupId, (access) => {
            access.staff_link.active = active;
        });
    }
    const { data } = await api.patch(`/api/groups/${groupId}/staff-link`, { active });
    return data;
}

/** PATCH /api/groups/{id}/access { rules: { …one or more } } → access */
export async function updateJoiningRules(groupId, rules) {
    if (USE_MOCK) {
        return changeAccess(groupId, (access) => {
            access.rules = { ...access.rules, ...rules };
        });
    }
    const { data } = await api.patch(`/api/groups/${groupId}/access`, { rules });
    return data;
}

// ---- Danger zone ---------------------------------------------------------------

/**
 * GET /api/groups/{id}/danger →
 * { group_name, deletion: { requested_at, deletes_at } | null,
 *   transfers: [{ id, host: { id, name }, status: 'waiting' | 'declined' }],
 *   candidates: [{ id, name, role }]   (verified Hosts in the group who can become Primary Host) }
 */
export async function getDangerZone(groupId) {
    if (USE_MOCK) return mock(storeFor(groupId).danger);
    const { data } = await api.get(`/api/groups/${groupId}/danger`);
    return data;
}

/** POST /api/groups/{id}/deletion → danger zone with `deletion` set (deleted after a 14-day wait) */
export async function requestDeletion(groupId) {
    if (USE_MOCK) {
        return changeDanger(groupId, (danger) => {
            const now = new Date();
            const deletesAt = new Date(now);
            deletesAt.setDate(deletesAt.getDate() + 14);
            danger.deletion = { requested_at: now.toISOString(), deletes_at: deletesAt.toISOString() };
        });
    }
    const { data } = await api.post(`/api/groups/${groupId}/deletion`);
    return data;
}

/** DELETE /api/groups/{id}/deletion → danger zone with `deletion` back to null */
export async function cancelDeletion(groupId) {
    if (USE_MOCK) {
        return changeDanger(groupId, (danger) => {
            danger.deletion = null;
        });
    }
    const { data } = await api.delete(`/api/groups/${groupId}/deletion`);
    return data;
}

/**
 * POST /api/groups/{id}/transfers { host_id, my_role, confirm_name } → danger zone with the new request
 * my_role: 'cohost' | 'coach' | 'member' | 'leave'. 422: errors.confirm_name when the name doesn't match.
 */
export async function requestTransfer(groupId, { hostId, myRole, confirmName }) {
    if (USE_MOCK) {
        return changeDanger(groupId, (danger) => {
            const host = danger.candidates.find((candidate) => candidate.id === hostId);
            danger.transfers = [
                {
                    id: `transfer-${Date.now()}`,
                    host: { id: host.id, name: host.name },
                    status: 'waiting',
                    my_role: myRole,
                },
                ...danger.transfers.filter((transfer) => transfer.host.id !== hostId),
            ];
        });
    }
    const { data } = await api.post(`/api/groups/${groupId}/transfers`, {
        host_id: hostId,
        my_role: myRole,
        confirm_name: confirmName,
    });
    return data;
}

/** DELETE /api/groups/{id}/transfers/{transferId} → danger zone without that request */
export async function cancelTransfer(groupId, transferId) {
    if (USE_MOCK) {
        return changeDanger(groupId, (danger) => {
            danger.transfers = danger.transfers.filter((transfer) => transfer.id !== transferId);
        });
    }
    const { data } = await api.delete(`/api/groups/${groupId}/transfers/${transferId}`);
    return data;
}

// ---- All history ---------------------------------------------------------------

/**
 * GET /api/groups/{id}/history?type=&actor=&days=&page= →
 * { events: [{ id, at, text, target: { label, url } | null, after, actor }], total, page, per_page, actors: [name] }
 * type: 'all' | 'members' | 'activities' | 'settings'. actor: a name or 'anyone'. days: 7 | 30 | 90 | 'all'.
 * The text reads "{text} {target}{after}", e.g. "Moved deadline on" + "Persuasive outline".
 */
export async function getHistory(groupId, { type = 'all', actor = 'anyone', days = 30, page = 1 }) {
    if (USE_MOCK) {
        const perPage = 12;
        const since = days === 'all' ? 0 : Date.now() - days * 86_400_000;
        const events = SAMPLE_HISTORY.filter(
            (event) =>
                (type === 'all' || event.type === type) &&
                (actor === 'anyone' || event.actor === actor) &&
                new Date(event.at).getTime() >= since,
        );
        const start = (page - 1) * perPage;
        return mock({
            events: events.slice(start, start + perPage),
            total: events.length,
            page,
            per_page: perPage,
            actors: [...new Set(SAMPLE_HISTORY.map((event) => event.actor))],
        });
    }
    const { data } = await api.get(`/api/groups/${groupId}/history`, { params: { type, actor, days, page } });
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps this state itself.

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

const stores = {};

/** Each group gets its own copy of the sample data. */
function storeFor(groupId) {
    stores[groupId] ??= structuredClone(SAMPLE_STORE);
    return stores[groupId];
}

function changeAccess(groupId, update) {
    const store = storeFor(groupId);
    update(store.access);
    store.summary.access_updated_at = new Date().toISOString();
    return mock(store.access);
}

function changeDanger(groupId, update) {
    update(storeFor(groupId).danger);
    return mock(storeFor(groupId).danger);
}

/** ISO time `days` from today at "HH:MM" (negative days are in the past). */
function at(days, hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString();
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample data for ACLC Speech Center (Primary Host Jane Cruz).
// ---------------------------------------------------------------------------

const SAMPLE_STORE = {
    summary: {
        profile_updated_at: at(-37, '10:00'),
        welcome_updated_at: at(-21, '09:00'),
        access_updated_at: at(-40, '15:00'),
        history_count: 48,
    },
    welcome: {
        enabled: true,
        title: 'Welcome to the ACLC Speech Center',
        message:
            'You’ve been added to your unit. Check Activities for your assignments, practice as many times as you need, and submit your best attempt before the deadline. Coaches review every submission.',
        rules: [
            { id: 'rule-1', text: 'Use your real name and your @aclc.edu.ph account.' },
            { id: 'rule-2', text: 'Submit your own work. AI drafts are for feedback only.' },
            { id: 'rule-3', text: 'Meet deadlines. Late submissions follow your unit’s late policy.' },
            { id: 'rule-4', text: 'Respect coaches and classmates in rehearsals and announcements.' },
            { id: 'rule-5', text: 'Recordings stay inside the group. Don’t share them outside.' },
        ],
        mustAgree: true,
        reagreeOnChange: true,
        updated_at: at(-21, '09:00'),
    },
    access: {
        staff_link: { url: 'khameo.app/join/AC-2210-STAFF', active: true },
        joining: 'approval',
        rules: { unit_links_need_approval: false, invite_by_account: true, members_see_list: true },
    },
    danger: {
        group_name: 'ACLC Speech Center',
        deletion: null,
        transfers: [
            { id: 'transfer-1', host: { id: 'alex', name: 'Alex Reyes' }, status: 'waiting', my_role: 'cohost' },
            { id: 'transfer-2', host: { id: 'rina', name: 'Rina Villanueva' }, status: 'declined', my_role: 'cohost' },
        ],
        candidates: [
            { id: 'alex', name: 'Alex Reyes', role: 'Co-Host' },
            { id: 'rina', name: 'Rina Villanueva', role: 'Coach' },
            { id: 'marco', name: 'Marco Dela Cruz', role: 'Coach' },
        ],
    },
};

const event = (id, days, time, type, text, target, actor, after = '') => ({
    id,
    at: at(days, time),
    type,
    text,
    target,
    after,
    actor,
});
const link = (label, url) => ({ label, url });
const G = '/groups/aclc-speech-center';

// 12 written events, then older ones repeated so there are 48 (like the design).
const RECENT = [
    event('e1', 0, '16:12', 'activities', 'Published', link('Practice question round', `${G}/activities`), 'System'),
    event('e2', 0, '14:05', 'members', 'Suspended', link('Ben Lim', `${G}/members`), 'Jane Cruz'),
    event('e3', 0, '09:30', 'activities', 'Pinned an announcement', null, 'Alex Reyes'),
    event(
        'e4',
        -2,
        '11:00',
        'activities',
        'Moved deadline on',
        link('Persuasive outline', `${G}/activities`),
        'Jane Cruz',
    ),
    event(
        'e5',
        -2,
        '10:00',
        'activities',
        'Finalized 3 evaluations on',
        link('Informative speech', `${G}/activities`),
        'Rina Villanueva',
    ),
    event('e6', -4, '15:00', 'members', 'Changed permissions for', link('Alex Reyes', `${G}/members`), 'Jane Cruz'),
    event('e7', -4, '14:00', 'settings', 'Replaced the invitation link', null, 'Jane Cruz'),
    event('e8', -6, '13:00', 'members', 'Approved', link('Rafael Cruz', `${G}/members`), 'Jane Cruz'),
    event('e9', -11, '12:00', 'activities', 'Cancelled', link('Panel Q&A mock', `${G}/activities`), 'Jane Cruz'),
    event(
        'e10',
        -11,
        '11:00',
        'activities',
        'Ended',
        link('Practice question round', `${G}/activities`),
        'Marco Dela Cruz',
        ', 22 submissions processed',
    ),
    event('e11', -12, '10:00', 'settings', 'Exported participation summary', null, 'Jane Cruz'),
    event('e12', -14, '09:00', 'members', 'Removed a post in Community', null, 'Alex Reyes'),
];

const SAMPLE_HISTORY = Array.from({ length: 48 }, (_, index) => {
    const base = RECENT[index % RECENT.length];
    if (index < RECENT.length) return base;
    const days = -14 - Math.floor(index / 3);
    return { ...base, id: `e${index + 1}`, at: at(days, '10:00') };
});