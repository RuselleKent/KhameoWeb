// FRONTEND ONLY: no backend yet. Every request the Solo Practice home and its Template Library make, in one place.
// While USE_MOCK is true, each function answers from the sample data at the bottom (changes last until reload).
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change.

import api from '../../lib/api';
import { findMockCriteriaTemplate } from './setup/setup.api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;

// ---- Shapes --------------------------------------------------------------------
// Draft:    { id, title, saved_at }   (a setup you left before recording)
// Session:  { id, title, recorded_at, length_seconds, retry_count,
//             status: 'processing' | 'failed' | 'evaluated',
//             processing: { step, total, label, percent, minutes_left } | null   (while processing)
//             score, feedback, compare_with: sessionId | null }                   (once evaluated)
// Template: { id, title, created_at, duration_minutes, role, audience,
//             criteria: { template_id: criteriaTemplateId | null, name },   (null and "Default" for the default weights)
//             delivery: 'visual' | 'memorized' | 'question' }
// Criteria templates (the other tab of the Template Library) live in setup/setup.api.js, shared with the
// setup's Criteria step so both always show the same list.

// ---- Solo Practice home --------------------------------------------------------

/** GET /api/practice/home → { draft: Draft | null, sessions: [Session] }   (newest first, at most 5) */
export async function getPracticeHome() {
    if (USE_MOCK) return mock({ draft: store.draft, sessions: store.sessions.slice(0, 5) });
    const { data } = await api.get('/api/practice/home');
    return data;
}

/** DELETE /api/practice/drafts/{id} → 204 */
export async function discardDraft(draftId) {
    if (USE_MOCK) {
        if (store.draft?.id === draftId) store.draft = null;
        return mock(null);
    }
    await api.delete(`/api/practice/drafts/${draftId}`);
    return null;
}

/** POST /api/practice/sessions/{id}/retry → Session (back to 'processing') */
export async function retryEvaluation(sessionId) {
    if (USE_MOCK) {
        const session = store.sessions.find((item) => item.id === sessionId);
        session.status = 'processing';
        session.retry_count += 1;
        session.processing = { step: 1, total: 3, label: 'Uploading recording', percent: 10, minutes_left: 2 };
        return mock(session);
    }
    const { data } = await api.post(`/api/practice/sessions/${sessionId}/retry`);
    return data;
}

/** DELETE /api/practice/sessions/{id} → 204 (removes the recording, transcript and evaluation) */
export async function deleteSession(sessionId) {
    if (USE_MOCK) {
        store.sessions = store.sessions.filter((item) => item.id !== sessionId);
        return mock(null);
    }
    await api.delete(`/api/practice/sessions/${sessionId}`);
    return null;
}

// ---- Template Library ----------------------------------------------------------

/**
 * GET /api/practice/templates → [Template]   (newest first)
 * criteria.name is the criteria template's current name; Default once that template is deleted.
 */
export async function getTemplates() {
    if (USE_MOCK) {
        return mock(
            store.templates.map((template) => {
                const criteria = findMockCriteriaTemplate(template.criteria.template_id);
                const linked = criteria ? { template_id: criteria.id, name: criteria.name } : DEFAULT_CRITERIA;
                return { ...template, criteria: linked };
            }),
        );
    }
    const { data } = await api.get('/api/practice/templates');
    return data;
}

/** DELETE /api/practice/templates/{id} → 204 (sessions already recorded with it stay in the history) */
export async function deleteTemplate(templateId) {
    if (USE_MOCK) {
        store.templates = store.templates.filter((item) => item.id !== templateId);
        return mock(null);
    }
    await api.delete(`/api/practice/templates/${templateId}`);
    return null;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps this state itself.

const DEFAULT_CRITERIA = { template_id: null, name: 'Default' };

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

/** ISO time `days` from today at "HH:MM" (negative days are in the past). */
function at(days, hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString();
}

/** ISO time `hours` ago. */
function hoursAgo(hours) {
    return new Date(Date.now() - hours * 3_600_000).toISOString();
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample data for Jane Cruz.
// ---------------------------------------------------------------------------

const store = {
    draft: { id: 'draft-1', title: 'Elevator pitch v4', saved_at: hoursAgo(2) },
    sessions: [
        {
            id: 'session-5',
            title: 'Capstone pitch, run 2',
            recorded_at: at(0, '14:41'),
            length_seconds: 252,
            retry_count: 0,
            status: 'processing',
            processing: { step: 1, total: 3, label: 'Transcribing audio', percent: 70, minutes_left: 1 },
            score: null,
            feedback: null,
            compare_with: null,
        },
        {
            id: 'session-4',
            title: 'Elevator pitch',
            recorded_at: at(0, '11:20'),
            length_seconds: 185,
            retry_count: 0,
            status: 'failed',
            processing: null,
            score: null,
            feedback: null,
            compare_with: null,
        },
        {
            id: 'session-3',
            title: 'Elevator pitch',
            recorded_at: at(-2, '18:10'),
            length_seconds: 182,
            retry_count: 0,
            status: 'evaluated',
            processing: null,
            score: 76,
            feedback: 'Clear opening; shorten the middle section.',
            compare_with: 'session-2',
        },
        {
            id: 'session-2',
            title: 'Elevator pitch',
            recorded_at: at(-5, '19:30'),
            length_seconds: 190,
            retry_count: 0,
            status: 'evaluated',
            processing: null,
            score: 70,
            feedback: 'Strong content; slow down in the closing.',
            compare_with: 'session-1',
        },
        {
            id: 'session-1',
            title: 'Elevator pitch',
            recorded_at: at(-9, '09:05'),
            length_seconds: 200,
            retry_count: 0,
            status: 'evaluated',
            processing: null,
            score: 64,
            feedback: 'Good structure; cut the filler words before key points.',
            compare_with: null,
        },
    ],
    templates: [
        {
            id: 'template-1',
            title: 'Capstone Project Proposal Defense',
            created_at: at(-22, '10:00'),
            duration_minutes: 15,
            role: 'Student',
            audience: 'Defense panel',
            criteria: DEFAULT_CRITERIA,
            delivery: 'visual',
        },
        {
            id: 'template-2',
            title: 'Scholarship Interview Prep',
            created_at: at(-22, '11:00'),
            duration_minutes: 30,
            role: 'Student',
            audience: 'Scholarship committee',
            criteria: { template_id: 'criteria-1', name: 'Thesis defense focus' },
            delivery: 'question',
        },
        {
            id: 'template-3',
            title: 'Academic Poster Presentation',
            created_at: at(-22, '13:00'),
            duration_minutes: 15,
            role: 'Student',
            audience: 'Professors',
            criteria: DEFAULT_CRITERIA,
            delivery: 'memorized',
        },
        {
            id: 'template-4',
            title: 'Class Report',
            created_at: at(-26, '09:00'),
            duration_minutes: 60,
            role: 'Student',
            audience: 'Classmates',
            criteria: DEFAULT_CRITERIA,
            delivery: 'visual',
        },
    ],
};
