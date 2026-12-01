// FRONTEND ONLY: no backend yet. Requests for joining and creating groups, in one place.
// While USE_MOCK is true, each function answers from the sample codes at the bottom of this file.
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The screens don't change,
// because each function already returns the response body in its final shape.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 400;

// ---- Join with code ------------------------------------------------------------

/**
 * GET /api/groups/lookup?code= →
 * { id, name, privacy: 'public' | 'private', member_count, primary_host, join_mode: 'open' | 'approval', logo_url, is_member }
 * 404 when no group has that code (or it expired).
 */
export async function lookupGroupCode(code) {
    if (USE_MOCK) {
        const group = SAMPLE_CODES[code];
        return group ? mock(group) : mockNotFound();
    }
    const { data } = await api.get('/api/groups/lookup', { params: { code } });
    return data;
}

/**
 * POST /api/groups/join { code } →
 * { status: 'joined', group_id }      (open groups: you're a member now)
 * { status: 'requested', group_id }   (the host approves first)
 */
export async function joinGroup(code) {
    if (USE_MOCK) {
        const group = SAMPLE_CODES[code];
        if (!group) return mockNotFound();
        return mock({ status: group.join_mode === 'open' ? 'joined' : 'requested', group_id: group.id });
    }
    const { data } = await api.post('/api/groups/join', { code });
    return data;
}

// ---- Create group --------------------------------------------------------------

/**
 * POST /api/groups (multipart: name, description, category, privacy, cover, …later steps) → { id }
 * 422: errors.name, errors.description, errors.category, errors.privacy, errors.cover
 * Sent once, from the last step of "Create group". Steps 2–5 aren't built yet.
 */
export async function createGroup(draft, cover) {
    if (USE_MOCK) return mock({ id: 'new-group' });
    const body = new FormData();
    Object.entries(draft).forEach(([key, value]) => body.append(key, value));
    if (cover) body.append('cover', cover);
    const { data } = await api.post('/api/groups', body);
    return data;
}

// ---- Mock helpers --------------------------------------------------------------

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

/** Rejects like axios does for a 404, so the screen handles it the same way. */
function mockNotFound() {
    return new Promise((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('Not found'), { response: { status: 404 } })), MOCK_DELAY_MS),
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: codes the mock knows. Try OMM-1030 (joins right away) or QCS-2201 (needs approval).
// ---------------------------------------------------------------------------

const SAMPLE_CODES = {
    'OMM-1030': {
        id: 'open-mic-mondays',
        name: 'Open Mic Mondays',
        privacy: 'public',
        member_count: 248,
        primary_host: 'Paolo Cruz',
        join_mode: 'open',
        logo_url: null,
        is_member: false,
    },
    'QCS-2201': {
        id: 'quezon-city-speakers',
        name: 'Quezon City Speakers',
        privacy: 'public',
        member_count: 96,
        primary_host: 'Ana Reyes',
        join_mode: 'approval',
        logo_url: null,
        is_member: false,
    },
    'ACLC-4821': {
        id: 'aclc-speech-center',
        name: 'ACLC Speech Center',
        privacy: 'private',
        member_count: 28,
        primary_host: 'Maria Santos',
        join_mode: 'approval',
        logo_url: null,
        is_member: true,
    },
};