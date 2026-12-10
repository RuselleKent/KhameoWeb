// FRONTEND ONLY: no backend yet. The "Set up your session" answers, kept in sessionStorage between the five
// steps (and a refresh) until "Start now" or "Schedule session" sends them. Solo Practice and Real Time
// Rehearsal share these steps; each keeps its own draft (see setupFlow.js), and Solo Practice is the default.

import { DEFAULT_PILLARS, factorTotal } from '../../groups/pages/activity/activitySetup';

export const SOLO_DRAFT_KEY = 'khameo.practiceDraft';
export const SOLO_SETUP_URL = '/practice/new/setup';

/**
 * Solo Practice scores only the four pillars (no hand-graded custom criteria: there's no evaluator),
 * so the default weights add up to 100 on their own. The factors are the same as group activities.
 */
const SOLO_WEIGHTS = { content: 30, delivery: 25, structure: 30, engagement: 15 };
export const SOLO_DEFAULT_PILLARS = DEFAULT_PILLARS.map((pillar) => ({ ...pillar, weight: SOLO_WEIGHTS[pillar.id] }));

/** Estimated time duration: an estimate for planning, not a hard limit. Custom goes up to 90 minutes. */
export const DURATION_PRESETS = [
    { minutes: 15, label: 'Up to 15 min' },
    { minutes: 30, label: '30 min' },
    { minutes: 60, label: '60 min' },
];
export const MAX_DURATION = 90;

// Each setup can have the AI write up to 10 questions in all (asked for a few at a time). Your own questions
// have no limit.
export const AI_QUESTIONS = 10;

export const REMIND_OPTIONS = ['10 minutes before', '30 minutes before', '1 hour before', '1 day before'];

/** The five steps. `path` is under the flow's setup URL; `next` is the hint beside Continue. */
export const SETUP_STEPS = [
    { path: '', label: 'Basics', next: 'Set your evaluation criteria' },
    { path: 'criteria', label: 'Criteria', next: 'Select delivery type' },
    { path: 'delivery', label: 'Delivery', next: 'Prepare your content' },
    { path: 'content', label: 'Content', next: 'Review your setup' },
    { path: 'review', label: 'Review', next: 'Test your microphone' },
];

export const stepUrl = (index, setupUrl = SOLO_SETUP_URL) =>
    `${setupUrl}${SETUP_STEPS[index].path ? `/${SETUP_STEPS[index].path}` : ''}`;

/**
 * sections: [{ section, index }] (the whole section and where it was);
 * slides: [{ slideId, sectionId }] (the slide and the section it came from).
 */
export function emptyRemoved() {
    return { sections: [], slides: [] };
}

export function emptyContent() {
    return {
        // { id, name, kind: 'slides' | 'script', slides?, words? } once uploaded.
        file: null,
        // Every slide from the upload by id: { id, number, title }. Sections list the ones they keep, in order.
        slides: {},
        // [{ id, title, slideIds: [slideId], script, points: [{ id, text }] }]
        // Visual outlines use slideIds; Memorized script uses script (exact words) and points (cues).
        sections: [],
        // What you removed in the section editor, so you can bring it back from the Removed tab.
        removed: emptyRemoved(),
        // What the upload said about how it was split ([{ code, message }]), e.g. that the AI was down and the
        // sections were split by rules. Shown above the section editor until dismissed.
        notices: [],

        topic: '',
        description: '',
        questions: [], // [{ id, text, ai, hint }] (hint: from the AI; '' for your own)
        aiQuestionsLeft: AI_QUESTIONS,
    };
}

export function emptyDraft() {
    return {
        title: '',
        duration: 15,
        customDuration: false,
        // [{ id, name, audiences: [{ id, name, selected }] }], loaded from getPracticeRoles() on step 1.
        roles: null,
        roleId: null,
        pillars: structuredClone(SOLO_DEFAULT_PILLARS),
        // Where the weights came from: the default, one of your criteria templates, or your own changes.
        // basedOn is the template (or "Default") you changed, shown as "Custom · from …".
        criteria: { source: 'default', templateId: null, name: 'Default', basedOn: null },
        delivery: { method: 'guided', goal: 'visual' },
        content: emptyContent(),
    };
}

export function loadDraft(key = SOLO_DRAFT_KEY) {
    try {
        const saved = JSON.parse(sessionStorage.getItem(key));
        return saved ? { ...emptyDraft(), ...saved } : null;
    } catch {
        return null;
    }
}

export function saveDraft(draft, key = SOLO_DRAFT_KEY) {
    try {
        sessionStorage.setItem(key, JSON.stringify(draft));
    } catch {
        // Storage full or blocked: the draft then only lasts until the page closes.
    }
}

export function clearDraft(key = SOLO_DRAFT_KEY) {
    try {
        sessionStorage.removeItem(key);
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

/** Which upload the delivery needs: slides for visual outlines, a script for memorizing. */
export function uploadKind(draft) {
    return draft.delivery.goal === 'script' ? 'script' : 'slides';
}

/** The uploaded file, or null when there's none yet (or it was for the other goal). */
export function currentFile(draft) {
    const { file } = draft.content;
    return file && file.kind === uploadKind(draft) ? file : null;
}

/** "Up to 15 min", "30 min", or "45 min (custom)". */
export function durationLabel(draft) {
    const preset = DURATION_PRESETS.find((item) => item.minutes === draft.duration);
    return !draft.customDuration && preset ? preset.label : `${draft.duration} min (custom)`;
}

/** Why "Continue" is blocked on a step, or null when it's fine. The backend checks again (422). */
export function stepProblem(index, draft) {
    if (index === 0) {
        if (!draft.title.trim()) return 'Add a presentation title to continue.';
        if (!Number.isInteger(draft.duration) || draft.duration < 1 || draft.duration > MAX_DURATION) {
            return `Set an estimated duration between 1 and ${MAX_DURATION} minutes.`;
        }
        if (!selectedRole(draft)) return 'Pick one of your roles to continue.';
        if (selectedAudiences(draft).length === 0) return 'Pick at least one target audience to continue.';
    }
    if (index === 1) {
        const problem = criteriaProblem(draft.pillars);
        if (problem) return problem;
    }
    if (index === 3) {
        const { content } = draft;
        if (draft.delivery.method === 'practice') {
            if (content.questions.length === 0) return 'Add at least one question to continue.';
            const empty = content.questions.some((question) => !question.text.trim());
            if (empty) return 'Fill in or remove empty questions.';
            return null;
        }
        if (!currentFile(draft)) return 'Upload your material to continue.';
        if (content.sections.length === 0) return 'Keep at least one section to continue.';
        if (content.sections.some((section) => !section.title.trim())) return 'Give every section a name.';
        if (uploadKind(draft) === 'slides' && content.sections.some((section) => section.slideIds.length === 0)) {
            return 'Every section needs at least one slide. Move slides in, or remove the empty section.';
        }
        if (uploadKind(draft) === 'script' && content.sections.some((section) => !section.script?.trim())) {
            return 'Every section needs its script. Type it in, or remove the empty section.';
        }
        if (uploadKind(draft) === 'script' && content.sections.some((section) => !section.points.some((point) => point.text.trim()))) {
            return 'Every section needs at least one key point. They’re what you’ll see while you present.';
        }
    }
    return null;
}

/** The first step that still has a problem, or -1 when everything is ready. */
export function firstProblemStep(draft) {
    return [0, 1, 2, 3].find((index) => stepProblem(index, draft)) ?? -1;
}

/** "Guided · Visual outlines · 5 sections" or "Practice question · 5 questions". */
export function deliveryLabel(draft) {
    const { delivery, content } = draft;
    if (delivery.method === 'practice') return `Practice question · ${content.questions.length} questions`;
    const goal = delivery.goal === 'script' ? 'Memorized script' : 'Visual outlines';
    return `Guided · ${goal} · ${content.sections.length} sections`;
}

export function pillarTotal(pillars) {
    return pillars.reduce((sum, pillar) => sum + pillar.weight, 0);
}

/** Why these weights can't be used or saved, or null when they're fine (the Criteria step and criteria templates). */
export function criteriaProblem(pillars) {
    if (pillarTotal(pillars) !== 100) return 'The four pillars must add up to 100%.';
    const uneven = pillars.find((pillar) => factorTotal(pillar) !== 100);
    return uneven ? `${uneven.name} factors must add up to 100%.` : null;
}

/** The draft fields for starting from a criteria template: its weights, selected on the Criteria step. */
export function criteriaFromTemplate(template) {
    return {
        pillars: structuredClone(template.pillars),
        criteria: { source: 'template', templateId: template.id, name: template.name, basedOn: null },
    };
}

/** "Default", a template's name, or "Custom · from Default". */
export function criteriaLabel(draft) {
    const { source, name, basedOn } = draft.criteria;
    if (source !== 'custom') return name;
    return basedOn ? `Custom · from ${basedOn}` : 'Custom';
}

/** The body createPracticeSession() and createRehearsal() send. `schedule` is null for "Do it now". */
export function toPayload(draft, schedule) {
    const role = selectedRole(draft);
    const { content } = draft;
    const guided = draft.delivery.method === 'guided';
    return {
        title: draft.title.trim(),
        estimated_minutes: draft.duration,
        role: { id: role.id, name: role.name },
        audiences: selectedAudiences(draft).map((audience) => audience.name),
        criteria: {
            source: draft.criteria.source,
            template_id: draft.criteria.source === 'template' ? draft.criteria.templateId : null,
            pillars: draft.pillars,
        },
        delivery: draft.delivery,
        content: guided
            ? {
                  // null for a script typed on the upload screen (there's no file).
                  file_id: content.file.typed ? null : content.file.id,
                  // Sections in the order you'll present them; removed slides and sections are left out.
                  // Visual outlines send slide_ids; Memorized script sends the exact script and key points.
                  sections: content.sections.map((section) => ({
                      title: section.title.trim(),
                      slide_ids: section.slideIds,
                      script: (section.script ?? '').trim(),
                      points: section.points.map((point) => point.text.trim()).filter(Boolean),
                  })),
              }
            : {
                  topic: content.topic.trim(),
                  description: content.description.trim(),
                  questions: content.questions.map((question) => ({
                      text: question.text.trim(),
                      ai: question.ai,
                      hint: question.hint ?? '',
                  })),
              },
        schedule,
    };
}