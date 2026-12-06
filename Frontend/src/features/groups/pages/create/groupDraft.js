// The "Create group" answers, kept between steps until the last step sends them with createGroup()
// in groups.api.js. Text answers live in sessionStorage (they survive a
// refresh); the cover image can't, so it stays in memory.

const STORAGE_KEY = 'khameo.createGroupDraft';

export const CATEGORIES = [
    'Presentation skills',
    'Public speaking',
    'Debate',
    'Storytelling',
    'Interview practice',
    'Business and pitching',
    'Academic',
    'Thesis defense',
];

export const EMPTY_DRAFT = {
    name: '',
    description: '',
    category: CATEGORIES[0],
    privacy: 'private',
    kind: 'school',
    organization: '',
};

// Shortest description that tells people what the group is for.
export const MIN_DESCRIPTION = 20;

let coverFile = null;

export function loadDraft() {
    try {
        return { ...EMPTY_DRAFT, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY)) };
    } catch {
        return { ...EMPTY_DRAFT };
    }
}

export function saveDraft(draft) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
        // Storage can be full or blocked; the draft then only lasts until the page closes.
    }
}

export function clearDraft() {
    coverFile = null;
    try {
        sessionStorage.removeItem(STORAGE_KEY);
    } catch {
        // Nothing to clear.
    }
}

export const getCover = () => coverFile;
export const setCover = (file) => {
    coverFile = file;
};

/** { name, description } messages for step 1, empty when it's fine. The backend checks again (422). */
export function basicsErrors(draft) {
    const errors = {};
    if (!draft.name.trim()) errors.name = 'Enter a group name.';
    if (draft.description.trim().length < MIN_DESCRIPTION) {
        errors.description = `Add at least ${MIN_DESCRIPTION} characters so people know what the group is for.`;
    }
    return errors;
}