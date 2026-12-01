// FRONTEND ONLY: no backend yet. The "Set up your session" answers, kept in sessionStorage between the
// five steps (and a refresh) until "Start now" or "Schedule session" sends them with createRehearsal().

import { criteriaTotal, DEFAULT_CUSTOM, DEFAULT_PILLARS, factorTotal } from '../../groups/pages/activity/activitySetup';

const STORAGE_KEY = 'khameo.rehearsalDraft';

export const TIME_LIMITS = [5, 10, 15, 20, 30, 45, 60];

export const REMIND_OPTIONS = ['10 minutes before', '30 minutes before', '1 hour before', '1 day before'];

/** The five steps. `path` is under /rehearsal/new/setup; `next` is the hint beside Continue. */
export const SETUP_STEPS = [
    { path: '', label: 'Basics', next: 'Set your evaluation criteria' },
    { path: 'criteria', label: 'Criteria', next: 'Select delivery type' },
    { path: 'delivery', label: 'Delivery', next: 'Prepare your presentation tools' },
    { path: 'content', label: 'Content', next: 'Review your setup' },
    { path: 'review', label: 'Review', next: 'Test microphone quality' },
];

export const stepUrl = (index) => `/rehearsal/new/setup${SETUP_STEPS[index].path ? `/${SETUP_STEPS[index].path}` : ''}`;

// FRONTEND ONLY: what "Use template" fills in. BACKEND: templates can come from getTemplates() later.
const TEMPLATES = {
    'thesis-defense': { title: 'Thesis defense run-through', timeLimit: 15 },
    'group-pitch': { title: 'Group pitch', timeLimit: 10 },
    'class-report': { title: 'Class report', timeLimit: 10 },
    'panel-qa': { title: 'Panel Q&A practice', timeLimit: 15, delivery: { method: 'practice', goal: 'visual' } },
};

export function emptyDraft(templateId) {
    return {
        title: '',
        timeLimit: 15,
        // [{ id, name, audiences: [{ id, name, selected }] }], loaded from getPracticeRoles() on step 1.
        roles: null,
        roleId: null,
        pillars: structuredClone(DEFAULT_PILLARS),
        custom: structuredClone(DEFAULT_CUSTOM),
        delivery: { method: 'guided', goal: 'visual' },
        // file: { id, name, slides } once uploaded; sections from the upload; topic and questions for Practice question.
        content: { file: null, sections: [], topic: '', questions: [] },
        ...TEMPLATES[templateId],
    };
}

export function loadDraft() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
        return saved ? { ...emptyDraft(), ...saved } : null;
    } catch {
        return null;
    }
}

export function saveDraft(draft) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
        // Storage full or blocked: the draft then only lasts until the page closes.
    }
}

export function clearDraft() {
    try {
        sessionStorage.removeItem(STORAGE_KEY);
    } catch {
        // Nothing to clear.
    }
}

/** The role picked on step 1, or undefined while the roles load. */
export function selectedRole(draft) {
    return draft.roles?.find((role) => role.id === draft.roleId);
}

export function selectedAudiences(draft) {
    return selectedRole(draft)?.audiences.filter((audience) => audience.selected) ?? [];
}

/** Why "Continue" is blocked on a step, or null when it's fine. The backend checks again (422). */
export function stepProblem(index, draft) {
    if (index === 0) {
        if (!draft.title.trim()) return 'Add a presentation title to continue.';
        if (!selectedRole(draft)) return 'Pick one of your roles to continue.';
        if (selectedAudiences(draft).length === 0) return 'Pick at least one target audience to continue.';
    }
    if (index === 1) {
        if (criteriaTotal(draft.pillars, draft.custom) !== 100) return 'Criteria must add up to 100%.';
        const uneven = draft.pillars.find((pillar) => factorTotal(pillar) !== 100);
        if (uneven) return `${uneven.name} factors must add up to 100%.`;
    }
    if (index === 3) {
        if (draft.delivery.method === 'guided' && !draft.content.file) return 'Upload your material to continue.';
        if (draft.delivery.method === 'practice' && draft.content.questions.length === 0) {
            return 'Add at least one question to continue.';
        }
    }
    return null;
}

/** The first step that still has a problem, or -1 when everything is ready. */
export function firstProblemStep(draft) {
    return [0, 1, 2, 3].find((index) => stepProblem(index, draft)) ?? -1;
}

/** "Guided · Visual outlines · 5 sections" or "Practice question · 8 questions". */
export function deliveryLabel(draft) {
    const { delivery, content } = draft;
    if (delivery.method === 'practice') return `Practice question · ${content.questions.length} questions`;
    const goal = delivery.goal === 'script' ? 'Memorized scripts' : 'Visual outlines';
    return `Guided · ${goal} · ${content.sections.length} sections`;
}

/** "Default" while the criteria are untouched, otherwise "Custom". */
export function criteriaLabel(draft) {
    const same =
        JSON.stringify(draft.pillars) === JSON.stringify(DEFAULT_PILLARS) &&
        JSON.stringify(draft.custom) === JSON.stringify(DEFAULT_CUSTOM);
    return same ? 'Default' : 'Custom';
}

/** The body createRehearsal() sends. `schedule` is null for "Do it now". */
export function toPayload(draft, schedule) {
    const role = selectedRole(draft);
    const { file, sections, topic, questions } = draft.content;
    return {
        title: draft.title.trim(),
        time_limit: draft.timeLimit,
        role: { id: role.id, name: role.name },
        audiences: selectedAudiences(draft).map((audience) => audience.name),
        criteria: { pillars: draft.pillars, custom: draft.custom },
        delivery: draft.delivery,
        content: draft.delivery.method === 'guided' ? { file_id: file?.id, sections } : { topic, questions },
        schedule,
        // Labels the mock keeps for the microphone page. The backend builds these itself.
        delivery_label: deliveryLabel(draft).split(' · ').slice(0, 2).join(' · '),
        material_label: file ? `${file.name} · ${file.slides} slides` : `${questions.length} questions`,
    };
}