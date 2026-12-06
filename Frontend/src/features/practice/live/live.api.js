// FRONTEND ONLY: no backend yet. Requests for the Solo Practice microphone test and recording room.
// - The session to record (what was set up) comes from Laravel.
// - A recording run and its ticket come from Laravel (Russel's endpoint); while USE_MOCK is true, the Brain's
//   local dev route makes the ticket instead, so you can record against your own Brain.
// - The live audio goes straight to the Brain over a WebSocket (see useLiveRecording.js and docs/api-brain.md).
// BACKEND: set USE_MOCK to false once Laravel has GET /api/practice/sessions/{id} and the runs endpoints.

import api from '../../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;
const STORE_KEY = 'khameo.practiceSessions';

/** The Brain (AI service). On your computer it runs on port 8001; set VITE_BRAIN_URL for a deployed one. */
export const BRAIN_URL = (import.meta.env.VITE_BRAIN_URL ?? 'http://localhost:8001').replace(/\/$/, '');

// ---- Shapes --------------------------------------------------------------------
// Session: { id, title, estimated_minutes, audiences: [name], mode: 'visual' | 'memorized' | 'question',
//            material: { name, kind: 'slides' | 'script', slides?, words? } | null,
//            sections: [{ id, title, slides: [{ id, number, title, image_url }], script, points: [text] }],
//            topic, questions: [{ id, text, hint }] }
// Run:     { run_id, brain_url, ticket }   (ticket: lets the browser open one live session for ~2 minutes)

/** GET /api/practice/sessions/{id} → Session. 404 when it doesn't exist or isn't yours. */
export async function getPracticeSession(sessionId) {
    if (USE_MOCK) {
        const session = mockSessionOf(sessionId);
        return session ? mock(session) : mockError(404);
    }
    const { data } = await api.get(`/api/practice/sessions/${sessionId}`);
    return data;
}

/**
 * GET {brain}/health → { reachable, transcription }
 * reachable: the Brain answered · transcription: its Gemini key is set (live words will show).
 * Never throws: an unreachable Brain answers { reachable: false }.
 */
export async function checkBrain() {
    try {
        const response = await fetch(`${BRAIN_URL}/health`, { signal: AbortSignal.timeout(4000) });
        if (!response.ok) return { reachable: false, transcription: false };
        const body = await response.json();
        return { reachable: true, transcription: body.gemini === 'on' };
    } catch {
        return { reachable: false, transcription: false };
    }
}

/** POST /api/practice/sessions/{id}/runs → Run. Starts one recording of the session. */
export async function startRun(sessionId) {
    if (USE_MOCK) return devTicket(`run-${sessionId}-${Date.now()}`);
    const { data } = await api.post(`/api/practice/sessions/${sessionId}/runs`);
    return data;
}

/** POST /api/practice/runs/{runId}/ticket → Run. A fresh ticket to reconnect to the same run. */
export async function renewTicket(runId) {
    if (USE_MOCK) return devTicket(runId);
    const { data } = await api.post(`/api/practice/runs/${runId}/ticket`);
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps this itself.

/**
 * A session the mock knows: one made by the setup (mock), or a demo. A demo id ending in "-fail"
 * (demo-visual-fail) is the same demo whose evaluation fails, for testing (see report.api.js).
 */
export function mockSessionOf(sessionId) {
    const saved = readStore()[sessionId];
    if (saved) return saved;
    const demo = DEMO_SESSIONS[sessionId.replace(/-fail$/, '')];
    return demo ? { ...demo, id: sessionId } : null;
}

/** What createPracticeSession() (mock) saved, so the microphone test and recording room can open it. */
export function rememberMockSession(session) {
    const store = readStore();
    store[session.id] = session;
    try {
        sessionStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {
        // Storage blocked: the session then only lasts until the page reloads.
    }
}

function readStore() {
    try {
        return JSON.parse(sessionStorage.getItem(STORE_KEY)) ?? {};
    } catch {
        return {};
    }
}

/** The Brain's local-only ticket route, standing in for Laravel. */
async function devTicket(runId) {
    const response = await fetch(`${BRAIN_URL}/v1/dev/ticket`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ run_id: runId }),
    });
    if (!response.ok) throw Object.assign(new Error('No ticket'), { response: { status: response.status } });
    const { ticket } = await response.json();
    return { run_id: runId, brain_url: `${BRAIN_URL.replace(/^http/, 'ws')}/v1/live`, ticket };
}

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

function mockError(status) {
    return new Promise((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('Request failed'), { response: { status } })), MOCK_DELAY_MS),
    );
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample sessions, so /practice/demo-visual/mic-check (and -memorized, -question) open
// without going through the setup first.
// ---------------------------------------------------------------------------

const DEMO_SLIDES = [
    ['Introduction', ['Supporting students before the thesis defense', 'Background']],
    ['Problem and objectives', ['The problem', 'Objectives']],
    ['Methods', ['Approach', 'Practice design', 'Evaluation plan', 'Participants']],
    ['Results', ['Results overview', 'Pacing', 'Confidence', 'Discussion']],
    ['Conclusion', ['Summary', 'Thank you']],
];

const DEMO_POINTS = [
    ['Presentation context', 'The core need', 'Problem statement and gaps', 'Proposed solution', 'Structure overview'],
    ['Audio-based speech evaluation', 'Two-tier grading engine', 'Engineering performance'],
    ['Frontend and mobile layer', 'Backend and services', 'Data management', 'Audio ingestion pipeline'],
    ['Streaming latency', 'Evaluation engine performance', 'Pipeline reliability', 'Data governance'],
    ['Summary of findings', 'Limitations', 'Future work'],
];

const DEMO_QUESTIONS = [
    [
        'Why did you choose an audio-only architecture instead of video?',
        'Think of privacy and what students feel comfortable with.',
    ],
    ['How does the decoupled technology stack handle real-time processing?', 'Name each part and the one job it does.'],
    ['Why stream audio at 16 kHz mono in small chunks?', 'Talk about upload delay and what speech needs.'],
    [
        'How does the two-tier grading separate section scores from the overall score?',
        'Start with one section, then the four pillars.',
    ],
    ['How do you keep stored recordings private?', 'Who can listen, and what can never be downloaded.'],
];

let slideNumber = 0;
const demoSections = DEMO_SLIDES.map(([title, slides], index) => ({
    id: `section-${index + 1}`,
    title,
    slides: slides.map((slideTitle) => {
        slideNumber += 1;
        return { id: `slide-${slideNumber}`, number: slideNumber, title: slideTitle, image_url: null };
    }),
    script: '',
    points: DEMO_POINTS[index],
}));

const DEMO_BASE = { title: 'Thesis defense run-through', estimated_minutes: 15, audiences: ['Defense panel'] };

const DEMO_SESSIONS = {
    'demo-visual': {
        ...DEMO_BASE,
        id: 'demo-visual',
        mode: 'visual',
        material: { name: 'KHAMEO_14_Slide_Defense_Presentation.pptx', kind: 'slides', slides: 14 },
        sections: demoSections.map((section) => ({ ...section, points: [] })),
        topic: '',
        questions: [],
    },
    'demo-memorized': {
        ...DEMO_BASE,
        id: 'demo-memorized',
        mode: 'memorized',
        material: { name: 'KHAMEO_Defense_Script.docx', kind: 'script', words: 367 },
        sections: demoSections.map((section) => ({ ...section, slides: [] })),
        topic: '',
        questions: [],
    },
    'demo-question': {
        ...DEMO_BASE,
        id: 'demo-question',
        mode: 'question',
        material: null,
        sections: [],
        topic: 'Our thesis: AI-assisted speech practice',
        questions: DEMO_QUESTIONS.map(([text, hint], index) => ({ id: `question-${index + 1}`, text, hint })),
    },
};