// FRONTEND ONLY: no backend yet. Requests for the Solo Practice "Set up your session" steps.
// While USE_MOCK is true, each function answers from the sample data at the bottom.
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change.
// The roles and audiences come from getPracticeRoles() in settings.api.js (the same list as Settings → Roles).

import api from '../../../lib/api';
import { rememberMockSession } from '../live/live.api';
import { SOLO_DEFAULT_PILLARS } from './setupDraft';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 500;

// ---- Starting from a saved draft or a template ---------------------------------

/**
 * GET /api/practice/drafts/{id} → the saved setup ({ title, duration, customDuration, delivery, … }),
 * the same fields as the draft in setupDraft.js. 404 when it was discarded.
 */
export async function getSetupDraft(draftId) {
    if (USE_MOCK) return SAMPLE_DRAFTS[draftId] ? mock(SAMPLE_DRAFTS[draftId]) : mockNotFound();
    const { data } = await api.get(`/api/practice/drafts/${draftId}`);
    return data;
}

/** GET /api/practice/templates/{id}/setup → the template's setup fields (no material). 404 when deleted. */
export async function getTemplateSetup(templateId) {
    if (USE_MOCK) return SAMPLE_TEMPLATES[templateId] ? mock(SAMPLE_TEMPLATES[templateId]) : mockNotFound();
    const { data } = await api.get(`/api/practice/templates/${templateId}/setup`);
    return data;
}

// ---- Criteria step: your evaluation criteria templates --------------------------

/**
 * GET /api/practice/criteria-templates → [{ id, name, pillars, created_at }]   (newest first)
 * pillars: the four pillars with weights and factors, the same shape as the draft's pillars.
 */
export async function getCriteriaTemplates() {
    if (USE_MOCK) return mock(criteriaTemplates);
    const { data } = await api.get('/api/practice/criteria-templates');
    return data;
}

/** POST /api/practice/criteria-templates { name, pillars } → the new template. 422: errors.name (taken or empty) */
export async function saveCriteriaTemplate({ name, pillars }) {
    if (USE_MOCK) {
        if (criteriaTemplates.some((template) => template.name.toLowerCase() === name.toLowerCase())) {
            return mockError(422, { name: ['You already have a template with this name.'] });
        }
        const template = { id: `criteria-${Date.now()}`, name, pillars, created_at: new Date().toISOString() };
        criteriaTemplates = [template, ...criteriaTemplates];
        return mock(template);
    }
    const { data } = await api.post('/api/practice/criteria-templates', { name, pillars });
    return data;
}

/** DELETE /api/practice/criteria-templates/{id} → 204 (sessions that used it keep their weights) */
export async function deleteCriteriaTemplate(templateId) {
    if (USE_MOCK) {
        criteriaTemplates = criteriaTemplates.filter((template) => template.id !== templateId);
        return mock(null);
    }
    await api.delete(`/api/practice/criteria-templates/${templateId}`);
    return null;
}

// ---- Content step --------------------------------------------------------------

/**
 * POST /api/practice/slides (multipart: file) →
 * { file: { id, name, kind: 'slides', slides }, slides: [{ id, number, title, image_url }],
 *   sections: [{ id, title, slideIds, script: '', points: [] }] }
 * The backend reads the slides and AI splits them into sections. 422: errors.file (type, size or over 50 slides).
 */
export async function uploadSlides(file) {
    if (USE_MOCK) {
        const slides = SLIDE_TITLES.map((title, index) => ({
            id: `slide-${index + 1}`,
            number: index + 1,
            title,
            image_url: null,
        }));
        const sections = SLIDE_SECTIONS.map(([title, from, to], index) => ({
            id: `section-${index + 1}`,
            title,
            slideIds: slides.slice(from - 1, to).map((slide) => slide.id),
            script: '',
            points: [],
        }));
        const uploaded = { id: `file-${Date.now()}`, name: file.name, kind: 'slides', slides: 14 };
        uploadedFiles[uploaded.id] = uploaded;
        return mock({ file: uploaded, slides, sections });
    }
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post('/api/practice/slides', body);
    return data;
}

/**
 * POST /api/practice/scripts (multipart: file) →
 * { file: { id, name, kind: 'script', words },
 *   sections: [{ id, title, script, points: [{ id, text }], slideIds: [] }] }
 * AI splits the script into sections (keeping your exact words, paragraphs split by a blank line) and picks
 * the key points of each. 422: errors.file.
 */
export async function uploadScript(file) {
    if (USE_MOCK) {
        const sections = SCRIPT_SECTIONS.map(([title, paragraphs, points], index) => ({
            id: `section-${index + 1}`,
            title,
            script: paragraphs.join('\n\n'),
            points: points.map((text, pointIndex) => ({ id: `point-${index + 1}-${pointIndex + 1}`, text })),
            slideIds: [],
        }));
        const words = sections.reduce((sum, section) => sum + section.script.split(/\s+/).length, 0);
        const uploaded = { id: `file-${Date.now()}`, name: file.name, kind: 'script', words };
        uploadedFiles[uploaded.id] = uploaded;
        return mock({ file: uploaded, sections });
        }
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post('/api/practice/scripts', body);
    return data;
}

/**
 * POST /api/practice/questions { topic, description, count, audiences } →
 * { questions: [{ id, text, ai: true }], tries_left }
 * Each setup gets 3 tries. 429 when there are none left.
 */
export async function generateQuestions(request) {
    if (USE_MOCK) {
        if (mockTriesLeft === 0) return mockError(429);
        mockTriesLeft -= 1;
        const start = (2 - mockTriesLeft) * 3;
        const questions = Array.from({ length: request.count }, (_, index) => ({
            id: `ai-${Date.now()}-${index}`,
            text: QUESTION_POOL[(start + index) % QUESTION_POOL.length],
            ai: true,
        }));
        return mock({ questions, tries_left: mockTriesLeft });
    }
    const { data } = await api.post('/api/practice/questions', request);
    return data;
}

// ---- Review step ---------------------------------------------------------------

/**
 * POST /api/practice/sessions { title, estimated_minutes, role, audiences, criteria, delivery, content, schedule }
 * → { id, title, starts_at }
 * schedule: null for "Do it now", or { starts_at, remind: ['1 hour before', …] } for later.
 */
export async function createPracticeSession(payload) {
    if (USE_MOCK) {
        const id = `practice-${Date.now()}`;
        rememberMockSession(toMockSession(id, payload));
        return mock({ id, title: payload.title, starts_at: payload.schedule?.starts_at ?? new Date().toISOString() });
    }
    const { data } = await api.post('/api/practice/sessions', payload);
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend keeps this itself.

let mockTriesLeft = 3;


// Uploaded files by id, so the mock session can show the material's name.
const uploadedFiles = {};

/** What GET /api/practice/sessions/{id} will answer (see live/live.api.js), made from the setup payload. */
function toMockSession(id, payload) {
    const { delivery, content } = payload;
    const mode = delivery.method === 'practice' ? 'question' : delivery.goal === 'script' ? 'memorized' : 'visual';
    const slideTitles = Object.fromEntries(SLIDE_TITLES.map((title, index) => [`slide-${index + 1}`, title]));
    return {
        id,
        title: payload.title,
        estimated_minutes: payload.estimated_minutes,
        audiences: payload.audiences,
        mode,
        material: mode === 'question' ? null : (uploadedFiles[content.file_id] ?? null),
        sections:
            mode === 'question'
                ? []
                : content.sections.map((section, index) => ({
                      id: `section-${index + 1}`,
                      title: section.title,
                      slides: section.slide_ids.map((slideId) => ({
                          id: slideId,
                          number: Number(slideId.split('-')[1]),
                          title: slideTitles[slideId] ?? 'Slide',
                          image_url: null,
                      })),
                      script: section.script,
                      points: section.points,
                  })),
        topic: mode === 'question' ? content.topic : '',
        questions:
            mode === 'question'
                ? content.questions.map((question, index) => ({
                      id: `question-${index + 1}`,
                      text: question.text,
                      // BACKEND: the AI writes a hint for each question (Phase 3).
                      hint: 'Start with your main point, then give one example.',
                  }))
                : [],
    };
}

let criteriaTemplates = [
    {
        id: 'criteria-2',
        name: 'Delivery drill',
        pillars: withWeights({ content: 15, delivery: 50, structure: 15, engagement: 20 }),
        created_at: '2026-11-20T09:00:00.000Z',
    },
    {
        id: 'criteria-1',
        name: 'Thesis defense focus',
        pillars: withWeights({ content: 40, delivery: 20, structure: 30, engagement: 10 }),
        created_at: '2026-11-10T09:00:00.000Z',
    },
];

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

function mockError(status, errors) {
    const response = { status, data: errors ? { errors } : {} };
    return new Promise((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('Request failed'), { response })), MOCK_DELAY_MS),
    );
}

/** The default pillars with other pillar weights (the factors stay the same). */
function withWeights(weights) {
    return SOLO_DEFAULT_PILLARS.map((pillar) => ({ ...pillar, weight: weights[pillar.id] }));
}

function mockNotFound() {
    return mockError(404);
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample data. Replace with the backend later.
// ---------------------------------------------------------------------------

const SAMPLE_DRAFTS = {
    'draft-1': {
        title: 'Elevator pitch v4',
        duration: 15,
        customDuration: false,
        delivery: { method: 'guided', goal: 'visual' },
    },
};

const SAMPLE_TEMPLATES = {
    'template-1': {
        title: 'Capstone Project Proposal Defense',
        duration: 15,
        delivery: { method: 'guided', goal: 'visual' },
    },
    'template-2': {
        title: 'Scholarship Interview Prep',
        duration: 30,
        delivery: { method: 'practice', goal: 'visual' },
    },
    'template-3': {
        title: 'Academic Poster Presentation',
        duration: 15,
        delivery: { method: 'guided', goal: 'script' },
    },
    'template-4': { title: 'Class Report', duration: 60, delivery: { method: 'guided', goal: 'visual' } },
};

const SLIDE_TITLES = [
    'Title',
    'Background',
    'The Problem',
    'Objectives',
    'Approach',
    'Practice Design',
    'Evaluation Plan',
    'Participants',
    'Results Overview',
    'Pacing',
    'Confidence',
    'Discussion',
    'Summary',
    'Thank You',
];

// [title, first slide, last slide]
const SLIDE_SECTIONS = [
    ['Introduction', 1, 2],
    ['Problem and objectives', 3, 4],
    ['Methods', 5, 8],
    ['Results', 9, 12],
    ['Conclusion', 13, 14],
];

// [title, paragraphs, key points]
const SCRIPT_SECTIONS = [
    [
        'Introduction',
        [
            'Good morning, panel members. Today we present KHAMEO, a web and mobile platform that helps students rehearse presentations and get clear, fair feedback before they face a real audience.',
            'Most students practice alone, with no one to tell them whether they spoke too fast, lost their structure or forgot a key idea. Teachers want to help, but they cannot listen to every rehearsal of every student.',
            'Our proposed solution records a rehearsal, evaluates it with AI against criteria the student or teacher chooses, and returns a report they can act on. In the next few minutes we will cover the problem, our methods, our results and what we learned.',
        ],
        [
            'Presentation context',
            'The core need',
            'Problem statement and gaps',
            'Proposed solution',
            'Structure overview',
        ],
    ],
    [
        'Problem and objectives',
        [
            'Existing tools either grade only the transcript or need a camera, which many students find uncomfortable. We chose audio-only evaluation so students can practice anywhere and feel less watched.',
            'Our first objective was a grading engine with two tiers: scores for each section of the talk, and an overall score across content, delivery, structure and engagement.',
            'Our second objective was performance. Feedback has to arrive within minutes, or students stop using it.',
        ],
        ['Audio-based speech evaluation', 'Two-tier grading engine', 'Engineering performance'],
    ],
    [
        'Methods',
        [
            'The web app is built with React, and the mobile app with React Native. Both talk to a Laravel backend that manages users, groups and sessions.',
            'Recordings are stored in Supabase. A Python service takes each recording, transcribes it, measures pacing and pauses, and sends the results to the grading engine.',
            'Audio is captured as 16 kHz mono and streamed in small chunks, so long rehearsals upload while the student is still speaking.',
        ],
        ['Frontend and mobile layer', 'Backend and services', 'Data management', 'Audio ingestion pipeline'],
    ],
    [
        'Results',
        [
            'In testing, streaming kept upload delay under two seconds for most recordings, even on slower connections.',
            'Evaluation scores agreed closely with scores from two human raters on content and structure, and less closely on engagement, which we discuss as a limitation.',
            'Across all test runs the pipeline finished without data loss, and every recording stayed private to its owner and their teacher.',
        ],
        ['Streaming latency', 'Evaluation engine performance', 'Pipeline reliability', 'Data governance'],
    ],
    [
        'Conclusion',
        [
            'To summarize, KHAMEO shows that audio-only rehearsal with structured AI feedback is practical and useful for students.',
            'Our main limitations are the small test group and the weaker agreement on engagement. Next, we plan a semester-long study with more classes and better engagement measures. Thank you, and we welcome your questions.',
        ],
        ['Summary of findings', 'Limitations', 'Future work'],
    ],
];

const QUESTION_POOL = [
    'Why did you choose an audio-only architecture instead of integrating video or webcam monitoring?',
    'How does the decoupled technology stack (React Native, Laravel, Supabase, Python) handle real-time processing?',
    'What is the operational purpose of configuring PyAudio for 16 kHz mono PCM streams with 512-byte buffer chunking?',
    'How does the two-tier grading framework separate per-section metrics from overall evaluation criteria?',
    'What mechanisms ensure strict data privacy for stored recordings?',
    'What would you change about your evaluation plan if you started again?',
    'Which result surprised you most, and why?',
    'What is the main limitation of your study?',
    'How would your system scale to a whole school?',
];