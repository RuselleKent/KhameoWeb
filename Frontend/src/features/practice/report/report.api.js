// FRONTEND ONLY: no backend yet. Every request the screens after recording make, in one place:
// - Recording saved: preview the first 30 seconds, send it for evaluation, or discard it
// - Evaluating: the 3 steps (upload, transcribe, score), and retrying a failed evaluation
// - The report: overall, and one report per section (or per question)
// - Practice History (search and filters), deleting a session, and comparing two attempts
// While USE_MOCK is true, each function answers from report.mock.js (kept in sessionStorage until the tab closes).
// BACKEND: set USE_MOCK to false once Laravel has the endpoints in docs/api-practice-report.md. The pages don't change.
// Recordings are stream-only: every audio `url` is for playing in the page, never a download.

import api from '../../../lib/api';
import {
    COMPARISONS,
    HISTORY,
    mockAudioUrl,
    mockReport,
    mockRecording,
    STEP_SECONDS,
} from './report.mock';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;
const STORE_KEY = 'khameo.practiceReports';

// ---- Shapes (full detail in docs/api-practice-report.md) ------------------------
// Status:     'saved' (recorded, not sent yet) | 'processing' | 'evaluated' | 'failed'
// Recording:  { session_id, title, mode, attempt, recorded_at, length_ms, status,
//               preview: { url, seconds } | null }            (the first 30 seconds only)
// Evaluation: { session_id, status, step: 'upload' | 'transcribe' | 'score' | null, step_number, total_steps,
//               seconds_left, retry_count, failure: { code } | null }
//               failure codes: 'too_quiet' | 'no_speech' | 'too_short' | 'connection' | 'service'
// Report:     { session_id, title, mode, recorded_at, presenter, plan_ms, used_ms, score, headline, summary, band,
//               weights, pillars, metrics, audio: { url, duration_ms }, parts: [Part], carry_forward, focus,
//               next_step }
// Part:       one section (Visual outlines, Memorized script) or one question (Practice question):
//             { index, title, question, start_ms, end_ms, plan_ms, score, change, note, headline, summary,
//               pillars, metrics, key_points, cue_openings, slides, transcript, what_worked, what_to_improve, tip }
// History:    { id, title, mode, recorded_at, length_ms, score, status }
// Comparison: { a: Attempt, b: Attempt, pillars, factors, metrics }

// ---- Recording saved -----------------------------------------------------------

/** GET /api/practice/sessions/{id}/recording → Recording. 404 when there's no recording (or it was discarded). */
export async function getRecording(sessionId) {
    if (USE_MOCK) {
        const entry = await mockEntry(sessionId);
        if (!entry) return mockError(404);
        const preview = previews.get(sessionId) ?? { url: mockAudioUrl(30_000), seconds: 30 };
        return mock({ ...recordingOf(entry), preview });
    }
    const { data } = await api.get(`/api/practice/sessions/${sessionId}/recording`);
    return data;
}

/** POST /api/practice/sessions/{id}/evaluate → Evaluation (status 'processing'). 409 when it was already sent. */
export async function sendForEvaluation(sessionId) {
    if (USE_MOCK) {
        const entry = await mockEntry(sessionId);
        if (!entry) return mockError(404);
        if (entry.status !== 'saved') return mockError(409);
        start(entry);
        return mock(evaluationOf(entry));
    }
    const { data } = await api.post(`/api/practice/sessions/${sessionId}/evaluate`);
    return data;
}

/** DELETE /api/practice/sessions/{id}/recording → 204. The recording is deleted for good (no undo). */
export async function discardRecording(sessionId) {
    if (USE_MOCK) {
        const store = readStore();
        delete store.entries[sessionId];
        store.discarded.push(sessionId);
        writeStore(store);
        previews.delete(sessionId);
        return mock(null);
    }
    await api.delete(`/api/practice/sessions/${sessionId}/recording`);
    return null;
}

// ---- Evaluating ----------------------------------------------------------------

/** GET /api/practice/sessions/{id}/evaluation → Evaluation. Poll it every few seconds while 'processing'. */
export async function getEvaluation(sessionId) {
    if (USE_MOCK) {
        const entry = await mockEntry(sessionId);
        return entry ? mock(evaluationOf(entry)) : mockError(404);
    }
    const { data } = await api.get(`/api/practice/sessions/${sessionId}/evaluation`);
    return data;
}

/** POST /api/practice/sessions/{id}/retry → Evaluation (back to 'processing'). 409 unless it 'failed'. */
export async function retryEvaluation(sessionId) {
    if (USE_MOCK) {
        const entry = await mockEntry(sessionId);
        if (!entry) return mockError(404);
        if (evaluationOf(entry).status !== 'failed') return mockError(409);
        entry.retry_count += 1;
        start(entry);
        return mock(evaluationOf(entry));
    }
    const { data } = await api.post(`/api/practice/sessions/${sessionId}/retry`);
    return data;
}

// ---- The report ----------------------------------------------------------------

/** GET /api/practice/sessions/{id}/report → Report. 409 while it isn't evaluated yet. */
export async function getReport(sessionId) {
    if (USE_MOCK) {
        const entry = await mockEntry(sessionId);
        if (!entry) return mockError(404);
        if (evaluationOf(entry).status !== 'evaluated') return mockError(409);
        return mock(mockReport(entry));
    }
    const { data } = await api.get(`/api/practice/sessions/${sessionId}/report`);
    return data;
}

// ---- Practice History ----------------------------------------------------------

/**
 * GET /api/practice/history?search=&from=&to=&modes[]=&statuses[]= → [History]   (newest first)
 * from / to: 'YYYY-MM-DD' (both included) · modes: 'visual' | 'memorized' | 'question' · statuses: see Status
 */
export async function getHistory({ search = '', from = '', to = '', modes = [], statuses = [] } = {}) {
    if (USE_MOCK) {
        const store = readStore();
        const recorded = Object.values(store.entries)
            .filter((entry) => !entry.seeded)
            .map((entry) => historyOf(entry));
        const seeded = HISTORY.filter((item) => !store.discarded.includes(item.id)).map((item) =>
            store.entries[item.id] ? historyOf(store.entries[item.id]) : item,
        );
        const term = search.trim().toLowerCase();
        const list = [...recorded, ...seeded]
            .filter((item) => !term || item.title.toLowerCase().includes(term))
            .filter((item) => !from || item.recorded_at.slice(0, 10) >= from)
            .filter((item) => !to || item.recorded_at.slice(0, 10) <= to)
            .filter((item) => !modes.length || modes.includes(item.mode))
            .filter((item) => !statuses.length || statuses.includes(item.status))
            .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at));
        return mock(list);
    }
    const { data } = await api.get('/api/practice/history', { params: { search, from, to, modes, statuses } });
    return data;
}

/** DELETE /api/practice/sessions/{id} → 204 (removes the recording, transcript and evaluation; no undo). */
export async function deleteSession(sessionId) {
    if (USE_MOCK) return discardRecording(sessionId);
    await api.delete(`/api/practice/sessions/${sessionId}`);
    return null;
}

/** GET /api/practice/compare?a={id}&b={id} → Comparison. 422 unless both are 'evaluated'. `a` is the older one. */
export async function compareAttempts(firstId, secondId) {
    if (USE_MOCK) {
        const comparison = COMPARISONS[`${firstId}|${secondId}`] ?? COMPARISONS[`${secondId}|${firstId}`];
        if (!comparison) return mockError(422);
        const withAudio = (attempt) => ({ ...attempt, audio: { url: mockAudioUrl(attempt.length_ms), duration_ms: attempt.length_ms } });
        return mock({ ...comparison, a: withAudio(comparison.a), b: withAudio(comparison.b) });
    }
    const { data } = await api.get('/api/practice/compare', { params: { a: firstId, b: secondId } });
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps all of this itself.
// Mock rules (handy for testing):
//   evaluating      takes about 18 seconds: upload 3 s, transcribe 8 s, score 7 s (see STEP_SECONDS)
//   failing         a session id ending in "-fail" (e.g. /practice/demo-visual-fail/…) fails while transcribing
//                   ("too quiet"); its first retry fails again, the second retry works
//   demo sessions   demo-visual, demo-memorized and demo-question (and -fail) can be opened without recording
//   history         7 sample sessions (completed, processing, failed, pending); "Elevator pitch v2" and "v3"
//                   can be compared

// The first-30-seconds preview from the recording room (a blob: URL), kept in memory only.
const previews = new Map();

/**
 * Called by the recording room once the recording is saved, so the "Recording saved" screen shows its real
 * length and plays its real first 30 seconds. FRONTEND ONLY: Laravel knows this itself.
 */
export function rememberMockRecording(sessionId, { lengthMs, preview }) {
    const store = readStore();
    const entry = store.entries[sessionId] ?? mockRecording(sessionId);
    if (!entry) return;
    Object.assign(entry, {
        length_ms: lengthMs,
        recorded_at: new Date().toISOString(),
        status: 'saved',
        sent_at: null,
        retry_count: 0,
    });
    store.entries[sessionId] = entry;
    store.discarded = store.discarded.filter((id) => id !== sessionId);
    writeStore(store);
    if (preview?.url) previews.set(sessionId, preview);
}

/** The stored entry, or a fresh one for a demo or sample session (null when it doesn't exist). */
async function mockEntry(sessionId) {
    const store = readStore();
    if (store.discarded.includes(sessionId)) return null;
    if (!store.entries[sessionId]) {
        const entry = mockRecording(sessionId);
        if (!entry) return null;
        store.entries[sessionId] = entry;
        writeStore(store);
    }
    return store.entries[sessionId];
}

/** Sends (or re-sends) it for evaluation. */
function start(entry) {
    entry.status = 'processing';
    entry.sent_at = Date.now();
    const store = readStore();
    store.entries[entry.session_id] = entry;
    writeStore(store);
}

/** Where the evaluation is now, worked out from when it was sent (the mock has no worker). */
function evaluationOf(entry) {
    const base = {
        session_id: entry.session_id,
        step: null,
        step_number: 0,
        total_steps: 3,
        seconds_left: 0,
        retry_count: entry.retry_count,
        failure: null,
    };
    if (entry.status !== 'processing') {
        return { ...base, status: entry.status, failure: entry.status === 'failed' ? { code: entry.failure ?? 'service' } : null };
    }
    const elapsed = (Date.now() - entry.sent_at) / 1000;
    const total = STEP_SECONDS.upload + STEP_SECONDS.transcribe + STEP_SECONDS.score;
    const fails = entry.session_id.endsWith('-fail') && entry.retry_count < 2;
    if (fails && elapsed >= STEP_SECONDS.upload + STEP_SECONDS.transcribe / 2) {
        return { ...base, status: 'failed', failure: { code: 'too_quiet' } };
    }
    if (elapsed >= total) return { ...base, status: 'evaluated' };
    const [step, stepNumber] =
        elapsed < STEP_SECONDS.upload
            ? ['upload', 1]
            : elapsed < STEP_SECONDS.upload + STEP_SECONDS.transcribe
              ? ['transcribe', 2]
              : ['score', 3];
    return { ...base, status: 'processing', step, step_number: stepNumber, seconds_left: Math.ceil(total - elapsed) };
}

function recordingOf(entry) {
    const { session_id, title, mode, attempt, recorded_at, length_ms } = entry;
    return { session_id, title, mode, attempt, recorded_at, length_ms, status: evaluationOf(entry).status };
}

function historyOf(entry) {
    const status = evaluationOf(entry).status;
    return {
        id: entry.session_id,
        title: entry.title,
        mode: entry.mode,
        recorded_at: entry.recorded_at,
        length_ms: entry.length_ms,
        score: status === 'evaluated' ? mockReport(entry).score : null,
        status: status === 'saved' ? 'pending' : status,
    };
}

function readStore() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORE_KEY));
        if (saved?.entries) return saved;
    } catch {
        // Storage blocked or broken: start again.
    }
    return { entries: {}, discarded: [] };
}

function writeStore(store) {
    try {
        sessionStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {
        // Storage full or blocked: changes then only last until the page reloads.
    }
}

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

function mockError(status) {
    return new Promise((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('Request failed'), { response: { status } })), MOCK_DELAY_MS),
    );
}
