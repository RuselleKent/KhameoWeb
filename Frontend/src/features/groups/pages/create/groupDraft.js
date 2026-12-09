// The "Create group" answers, kept between steps until the Rules step sends them with createGroup() (and the
// rules with saveWelcomeScreen()). Text answers live in sessionStorage (they survive a refresh); the cover
// image can't, so it stays in memory.
//
// Private groups belong to an institution or company (verified Hosts only); public groups are communities.
// The API sets `kind` from `privacy`, so the draft has no kind of its own.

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
    privacy: 'public',
    organization: '',
    // [{ id, text }], saved as the group's welcome-screen rules right after it's created.
    rules: [],
    // New members agree to the rules before they enter the group.
    mustAgree: true,
};

export const MAX_RULES = 10;
export const MAX_RULE_LENGTH = 120;

export { LAUNCH_MEMBERS } from '../../groups.api';

/** Rules to add with one click. Audio is stream-only in Khameo, so one of them says so. */
export const SUGGESTED_RULES = [
    'Be respectful. Critique the speech, not the speaker.',
    'Give feedback that is specific and kind.',
    'Don’t record or share other members’ audio.',
    'Submit before the deadline. Late entries aren’t accepted.',
    'Speak in English during activities.',
];

/** A rule id the API accepts (a short string, unique in the group). */
export function newRuleId() {
    return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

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

/**
 * { name, description, privacy, organization } messages for step 1, empty when it's fine.
 * `verifiedHost` is whether the user may make a private group. The backend checks again (403 / 422).
 */
export function basicsErrors(draft, verifiedHost) {
    const errors = {};
    if (!draft.name.trim()) errors.name = 'Enter a group name.';
    if (draft.description.trim().length < MIN_DESCRIPTION) {
        errors.description = `Add at least ${MIN_DESCRIPTION} characters so people know what the group is for.`;
    }
    if (draft.privacy === 'private') {
        if (!verifiedHost) errors.privacy = 'Only verified Hosts can create private groups.';
        if (!draft.organization.trim()) errors.organization = 'Enter the institution or company name.';
    }
    return errors;
}

/** Message for the Rules step, or null when it's fine. */
export function rulesError(draft) {
    const rules = draft.rules.filter((rule) => rule.text.trim());
    if (rules.length === 0) return 'Add at least one rule for your members.';
    if (draft.rules.some((rule) => !rule.text.trim())) return 'Write every rule, or remove the empty one.';
    return null;
}