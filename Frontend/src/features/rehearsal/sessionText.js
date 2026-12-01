// FRONTEND ONLY: no backend yet. Small helpers for describing a rehearsal, shared by every page.

/** 240 → "4:00" (minutes:seconds). */
export function formatPartTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Total length of the parts, in whole minutes. */
export function totalMinutes(parts) {
    return Math.round(parts.reduce((sum, part) => sum + part.seconds, 0) / 60);
}

export function assignedCount(parts) {
    return parts.filter((part) => part.speaker).length;
}

export function joinedMembers(members) {
    return members.filter((member) => member.status === 'joined');
}

/** "4 of 5 parts assigned · Results needs a speaker." or "All 5 parts assigned." */
export function partsSummary(parts) {
    const open = parts.filter((part) => !part.speaker);
    if (open.length === 0) return `All ${parts.length} parts assigned.`;
    const names = open.map((part) => part.title).join(', ');
    const verb = open.length === 1 ? 'needs a speaker' : 'need speakers';
    return `${parts.length - open.length} of ${parts.length} parts assigned · ${names} ${verb}.`;
}

/** How each mic state looks (Pill tone and label). */
export const MIC_STATUS = {
    ready: { label: 'Mic ready', tone: 'success' },
    testing: { label: 'Testing mic', tone: 'neutral' },
    untested: { label: 'Mic not tested', tone: 'neutral' },
    not_joined: { label: 'Not joined', tone: 'warning' },
};

// Links to the lobby's parts and invite boxes (the lobby page scrolls to them).
export const lobbyUrl = (id, section) => `/rehearsal/${id}/lobby${section ? `#${section}` : ''}`;
export const micTestUrl = (id) => `/rehearsal/${id}/mic-test`;