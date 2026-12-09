// FRONTEND ONLY: no backend yet. Requests for the Solo Practice "Set up your session" steps.
// While USE_MOCK is true, each function answers from the sample data at the bottom.
// BACKEND: set USE_MOCK to false once the Laravel endpoints exist. The pages don't change.
// The roles and audiences come from getPracticeRoles() in settings.api.js (the same list as Settings → Roles).

import axios from 'axios';
import api from '../../../lib/api';
import { BRAIN_URL, rememberMockSession } from '../live/live.api';
import { criteriaFromTemplate, loadDraft, SOLO_DEFAULT_PILLARS } from './setupDraft';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

/**
 * Where uploaded slides and scripts are read and split into sections:
 * - 'mock':    sample sections, nothing leaves the browser.
 * - 'brain':   your local Brain's dev routes (run it on port 8001): real sections and slide pictures.
 * - 'laravel': Laravel, which stores the file and asks the Brain (the real setup).
 * BACKEND: switch to 'laravel' once POST /api/practice/slides and /api/practice/scripts exist.
 */
export const UPLOADS_FROM = 'brain';

/** Where AI practice questions are written: 'mock' (sample questions), 'brain' (your local Brain) or 'laravel'. */
export const QUESTIONS_FROM = 'brain';

// Reading a big deck and drawing its slides can take a while; after this the upload gives up.
const UPLOAD_TIMEOUT_MS = 120_000;

// The Brain gives the AI 30 seconds to write questions; a little more covers the trip there and back.
const QUESTIONS_TIMEOUT_MS = 45_000;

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

/**
 * GET /api/practice/templates/{id}/setup → the template's setup fields (no material). 404 when deleted.
 * When it uses one of your criteria templates, it also has that template's `pillars` and
 * `criteria: { source: 'template', templateId, name, basedOn: null }` (Default when that template was deleted).
 */
export async function getTemplateSetup(templateId) {
    if (USE_MOCK) {
        const sample = SAMPLE_TEMPLATES[templateId];
        if (!sample) return mockNotFound();
        const { criteriaTemplateId, ...fields } = sample;
        const criteria = findMockCriteriaTemplate(criteriaTemplateId);
        return mock(criteria ? { ...fields, ...criteriaFromTemplate(criteria) } : fields);
    }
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

/** GET /api/practice/criteria-templates/{id} → { id, name, pillars, created_at }. 404 when deleted. */
export async function getCriteriaTemplate(templateId) {
    if (USE_MOCK) {
        const template = findMockCriteriaTemplate(templateId);
        return template ? mock(template) : mockNotFound();
    }
    const { data } = await api.get(`/api/practice/criteria-templates/${templateId}`);
    return data;
}

/** POST /api/practice/criteria-templates { name, pillars } → the new template. 422: errors.name (taken or empty) */
export async function saveCriteriaTemplate({ name, pillars }) {
    if (USE_MOCK) {
        if (nameTaken(name)) return mockError(422, { name: [NAME_TAKEN] });
        const template = { id: `criteria-${Date.now()}`, name, pillars, created_at: new Date().toISOString() };
        criteriaTemplates = [template, ...criteriaTemplates];
        return mock(template);
    }
    const { data } = await api.post('/api/practice/criteria-templates', { name, pillars });
    return data;
}

/**
 * PUT /api/practice/criteria-templates/{id} { name, pillars } → the updated template.
 * 422: errors.name (taken or empty), errors.pillars (not 100%). 404 when deleted.
 * Sessions already recorded keep the weights they were scored with.
 */
export async function updateCriteriaTemplate(templateId, { name, pillars }) {
    if (USE_MOCK) {
        const template = findMockCriteriaTemplate(templateId);
        if (!template) return mockNotFound();
        if (nameTaken(name, templateId)) return mockError(422, { name: [NAME_TAKEN] });
        Object.assign(template, { name, pillars: structuredClone(pillars) });
        return mock(template);
    }
    const { data } = await api.put(`/api/practice/criteria-templates/${templateId}`, { name, pillars });
    return data;
}

/**
 * DELETE /api/practice/criteria-templates/{id} → 204
 * Sessions that used it keep their weights; practice templates that used it go back to Default.
 */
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
 *   sections: [{ id, title, slideIds, script: '', points: [] }], ai, warnings: [{ code, message }] }
 * The backend reads the slides and AI splits them into sections. `ai` is false when the AI was down and the
 * Brain split them by rules; `warnings` then says so. 422: errors.file (type, size, over 50 slides…).
 * `signal` (an AbortSignal) cancels the upload.
 */
export async function uploadSlides(file, { signal } = {}) {
    if (UPLOADS_FROM === 'brain') return fromBrainSlides(file, await brainUpload('slides', file, signal));
    if (UPLOADS_FROM === 'mock') {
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
        return mock({ file: uploaded, slides, sections, ai: true, warnings: [] });
    }
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post('/api/practice/slides', body, { signal, timeout: UPLOAD_TIMEOUT_MS });
    return data;
}

/**
 * POST /api/practice/scripts (multipart: file) →
 * { file: { id, name, kind: 'script', words },
 *   sections: [{ id, title, script, points: [{ id, text }], slideIds: [] }], ai, warnings: [{ code, message }] }
 * AI splits the script into sections (keeping your exact words, paragraphs split by a blank line) and picks
 * the key points of each; when the AI is down the Brain splits it by rules (`ai: false` and a warning).
 * 422: errors.file. `signal` (an AbortSignal) cancels the upload.
 */
export async function uploadScript(file, { signal } = {}) {
    if (UPLOADS_FROM === 'brain') return fromBrainScript(file, await brainUpload('script', file, signal));
    if (UPLOADS_FROM === 'mock') {
        const sections = SCRIPT_SECTIONS.map(([title, paragraphs, points], index) => ({
            id: `section-${index + 1}`,
            title,
            script: paragraphs.join('\n\n'),
            points: points.map((text, pointIndex) => ({ id: `point-${index + 1}-${pointIndex + 1}`, text })),
            slideIds: [],
        }));
        const words = sections.reduce((sum, section) => sum + section.script.split(/\s+/).length, 0);
        const uploaded = { id: `file-${Date.now()}`, name: file.name, kind: 'script', words };
        return mock({ file: uploaded, sections, ai: true, warnings: [] });
    }
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post('/api/practice/scripts', body, { signal, timeout: UPLOAD_TIMEOUT_MS });
    return data;
}

// ---- Uploads through your local Brain (UPLOADS_FROM = 'brain') -------------------
// FRONTEND ONLY: Laravel will do this mapping and give real ids. Errors keep Laravel's shape
// ({ errors: { file: [...] } }), so the upload screen shows them the same way.

async function brainUpload(kind, file, signal) {
    const body = new FormData();
    body.append('file', file);
    const { data } = await axios.post(`${BRAIN_URL}/v1/dev/documents/${kind}`, body, {
        signal,
        timeout: UPLOAD_TIMEOUT_MS,
    });
    return data;
}

function fromBrainSlides(file, data) {
    const stamp = Date.now();
    const slides = data.slides.map((slide) => ({
        id: `slide-${stamp}-${slide.number}`,
        number: slide.number,
        title: slide.title || `Slide ${slide.number}`,
        image_url: slide.image_url ?? null,
    }));
    const sections = data.sections.map((section, index) => ({
        id: `section-${stamp}-${index + 1}`,
        title: section.title,
        slideIds: slides.slice(section.first_slide - 1, section.last_slide).map((slide) => slide.id),
        script: '',
        points: [],
    }));
    return {
        file: { id: `file-${stamp}`, name: file.name, kind: 'slides', slides: slides.length },
        slides,
        sections,
        ai: data.ai,
        warnings: data.warnings,
    };
}

function fromBrainScript(file, data) {
    const stamp = Date.now();
    const sections = data.sections.map((section, index) => ({
        id: `section-${stamp}-${index + 1}`,
        title: section.title,
        script: section.script,
        points: section.points.map((text, pointIndex) => ({ id: `point-${stamp}-${index + 1}-${pointIndex + 1}`, text })),
        slideIds: [],
    }));
    return {
        file: { id: `file-${stamp}`, name: file.name, kind: 'script', words: data.words },
        sections,
        ai: data.ai,
        warnings: data.warnings,
    };
}

/**
 * POST /api/practice/questions { topic, description, audiences, count, avoid } →
 * { questions: [{ id, text, hint, ai: true }], questions_left }
 * The AI writes `count` new questions (and a hint for each) from the topic and description, without repeating
 * `avoid` (the questions already on the list). Each setup can get 10 AI questions in all: the backend keeps the
 * count and answers 429 when none are left, 503 when the AI is down (nothing is used up then).
 * `left` is only for the 'mock' and 'brain' modes, where the browser keeps the count itself.
 */
export async function generateQuestions({ left, ...request }, { signal } = {}) {
    if (QUESTIONS_FROM === 'brain') {
        if (left < request.count) return mockError(429);
        const { data } = await axios.post(`${BRAIN_URL}/v1/dev/questions`, request, {
            signal,
            timeout: QUESTIONS_TIMEOUT_MS,
        });
        const stamp = Date.now();
        const questions = data.questions.map((question, index) => ({
            id: `ai-${stamp}-${index}`,
            text: question.text,
            hint: question.hint,
            ai: true,
        }));
        return { questions, questions_left: left - questions.length };
    }
    if (QUESTIONS_FROM === 'mock') {
        if (left < request.count) return mockError(429);
        const used = new Set(request.avoid);
        const questions = QUESTION_POOL.filter((text) => !used.has(text))
            .slice(0, request.count)
            .map((text, index) => ({
                id: `ai-${Date.now()}-${index}`,
                text,
                hint: 'Start with your main point, then give one example.',
                ai: true,
            }));
        return mock({ questions, questions_left: left - questions.length });
    }
    const { data } = await api.post('/api/practice/questions', request, { signal, timeout: QUESTIONS_TIMEOUT_MS });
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

const NAME_TAKEN = 'You already have a template with this name.';

/** FRONTEND ONLY: whether another criteria template already has this name (the backend checks this itself). */
function nameTaken(name, exceptId = null) {
    return criteriaTemplates.some(
        (template) => template.id !== exceptId && template.name.toLowerCase() === name.toLowerCase(),
    );
}

/**
 * FRONTEND ONLY: the mock criteria template with this id, or undefined. practice.api.js uses it to show a
 * practice template's current criteria name (the backend joins it itself).
 */
export function findMockCriteriaTemplate(templateId) {
    return criteriaTemplates.find((template) => template.id === templateId);
}

/** What GET /api/practice/sessions/{id} will answer (see live/live.api.js), made from the setup payload. */
function toMockSession(id, payload) {
    const { delivery, content } = payload;
    const mode = delivery.method === 'practice' ? 'question' : delivery.goal === 'script' ? 'memorized' : 'visual';
    // The setup draft still holds the uploaded file and its slides (pictures included) until the session starts.
    const draftContent = loadDraft()?.content;
    const slides = draftContent?.slides ?? {};
    const file = draftContent?.file;
    return {
        id,
        title: payload.title,
        estimated_minutes: payload.estimated_minutes,
        audiences: payload.audiences,
        mode,
        material:
            mode === 'question' || !file
                ? null
                : { name: file.name, kind: file.kind, slides: file.slides, words: file.words },
        sections:
            mode === 'question'
                ? []
                : content.sections.map((section, index) => ({
                      id: `section-${index + 1}`,
                      title: section.title,
                      slides: section.slide_ids.map((slideId) => ({
                          id: slideId,
                          number: slides[slideId]?.number ?? 0,
                          title: slides[slideId]?.title ?? 'Slide',
                          image_url: slides[slideId]?.image_url ?? null,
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
                      // AI questions come with a hint; your own have none ('').
                      hint: question.hint,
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
        // Uses the "Thesis defense focus" criteria template.
        criteriaTemplateId: 'criteria-1',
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