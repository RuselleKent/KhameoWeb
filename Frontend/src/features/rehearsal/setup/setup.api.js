// FRONTEND ONLY: no backend yet. Requests for saving a Real Time Rehearsal from "Set up your session" and for
// its microphone test. While USE_MOCK is true, each function answers from the mock below
// (created sessions last until the page is reloaded).
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change.
// The steps themselves (uploads, AI questions, criteria templates) are shared with Solo Practice and use
// features/practice/setup/setup.api.js.

import api from '../../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 500;

// ---- Review step ---------------------------------------------------------------

/**
 * POST /api/rehearsals { title, estimated_minutes, role, audiences, criteria, delivery, content, schedule } → Session
 * The same body as POST /api/practice/sessions.
 * schedule: null for "Do it now", or { starts_at, remind: ['1 hour before', …] } for later.
 * Session: { id, title, estimated_minutes, audience, delivery, material, starts_at }
 */
export async function createRehearsal(payload) {
    if (USE_MOCK) {
        const id = `rehearsal-${Date.now()}`;
        created[id] = {
            id,
            title: payload.title,
            estimated_minutes: payload.estimated_minutes,
            audience: payload.audiences.join(', '),
            delivery: payload.delivery_label,
            material: payload.material_label,
            starts_at: payload.schedule?.starts_at ?? new Date().toISOString(),
        };
        return mock(created[id]);
    }
    const { data } = await api.post('/api/rehearsals', payload);
    return data;
}

// ---- Microphone test -----------------------------------------------------------

/** GET /api/rehearsals/{id} → Session (the summary shown beside the microphone test). 404 when it's gone. */
export async function getRehearsal(id) {
    if (USE_MOCK) return created[id] ? mock(created[id]) : mockNotFound();
    const { data } = await api.get(`/api/rehearsals/${id}`);
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps this itself.

const created = {};

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

function mockNotFound() {
    return new Promise((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('Not found'), { response: { status: 404 } })), MOCK_DELAY_MS),
    );
}