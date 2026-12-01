// FRONTEND ONLY: no backend yet. Requests for "Set up your session" (New rehearsal → Start from scratch)
// and its microphone test. While USE_MOCK is true, each function answers from the mock below
// (created sessions last until the page is reloaded).
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change.
// The roles and audiences come from getPracticeRoles() in settings.api.js (the same list as Settings → Roles).

import api from '../../../lib/api';
import { SAMPLE_SECTIONS } from '../../groups/pages/activity/activitySetup';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 500;

// ---- Content step --------------------------------------------------------------

/**
 * POST /api/rehearsals/material (multipart: file) → { file: { id, name, slides }, sections: [{ id, title, from, to, minutes }] }
 * The backend counts the slides and AI splits them into sections. 422: errors.file (type, size or over 50 slides).
 */
export async function uploadMaterial(file) {
    if (USE_MOCK) {
        return mock({ file: { id: `file-${Date.now()}`, name: file.name, slides: 14 }, sections: SAMPLE_SECTIONS });
    }
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post('/api/rehearsals/material', body);
    return data;
}

/** POST /api/rehearsals/questions { topic, audiences } → { questions: [{ id, text }] } (AI writes them) */
export async function writeQuestions(topic, audiences) {
    if (USE_MOCK) {
        const about = topic.trim() || 'your topic';
        const who = audiences[0] ?? 'your audience';
        return mock({
            questions: [
                `What problem does ${about} solve, in one sentence?`,
                `Why should ${who} care about ${about}?`,
                `What is the strongest evidence behind ${about}?`,
                `What would you change about ${about} if you started again?`,
                `What is the main risk or limitation of ${about}?`,
            ].map((text, index) => ({ id: `ai-${Date.now()}-${index}`, text })),
        });
    }
    const { data } = await api.post('/api/rehearsals/questions', { topic, audiences });
    return data;
}

// ---- Review step ---------------------------------------------------------------

/**
 * POST /api/rehearsals { title, time_limit, role, audiences, criteria, delivery, content, schedule } → Session
 * schedule: null for "Do it now", or { starts_at, remind: ['1 hour before', …] } for later.
 * Session: { id, title, time_limit, audience, delivery, material, starts_at }
 */
export async function createRehearsal(payload) {
    if (USE_MOCK) {
        const id = `solo-${Date.now()}`;
        created[id] = {
            id,
            title: payload.title,
            time_limit: payload.time_limit,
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