// Every request the Groups pages make, in one place.
// Built in Laravel (docs/api-groups.md): the Groups list and one group's header, for every role.
// Join with code is built too (sections 3–5). Still mocked (USE_MOCK): create group.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
// Create group.
export const USE_MOCK = true;

const MOCK_DELAY_MS = 400;

// ---- Roles ---------------------------------------------------------------------

/** How each role is written on screen. */
export const ROLE_LABELS = {
    primary_host: 'Primary Host',
    co_host: 'Co-Host',
    coach: 'Coach',
    member: 'Member',
};

/**
 * The role view the dashboard shows (its tabs and pages), from the group's privacy and your role there.
 * A private-group Member joined one Unit; a public-group Member takes slots in activities.
 */
const ROLE_VIEWS = {
    private: { primary_host: 'host', co_host: 'cohost', coach: 'coach', member: 'unitMember' },
    public: { primary_host: 'publicHost', co_host: 'publicCohost', coach: 'publicCoach', member: 'member' },
};

/** True when you run the group: its Primary Host or a Co-Host. */
export function isHostingRole(role) {
    return role === 'primary_host' || role === 'co_host';
}

/** "private" → "Private". */
export function privacyLabel(privacy) {
    return privacy === 'public' ? 'Public' : 'Private';
}

// ---- Your groups ---------------------------------------------------------------

/**
 * GET /api/groups → { groups: [Group] }, most recently joined first (docs/api-groups.md section 1).
 * Resolves with cards for the Groups list: { id, name, visibility, role, hosting, memberCount, icon }.
 */
export async function getMyGroups() {
    const { data } = await api.get('/api/groups');
    return data.groups.map(toGroupCard);
}

/**
 * GET /api/groups/{id} → Group (docs/api-groups.md section 2). 404 when you aren't in it.
 * Resolves with what the dashboard pages read from useOutletContext():
 * { id, name, kind, visibility, organization, memberCount, primaryHost, role }, where `role` is the role view.
 */
export async function getGroup(id) {
    const { data } = await api.get(`/api/groups/${id}`);
    return toGroupView(data);
}

function toGroupCard(group) {
    return {
        id: group.id,
        name: group.name,
        visibility: privacyLabel(group.privacy),
        role: ROLE_LABELS[group.my_role],
        hosting: isHostingRole(group.my_role),
        memberCount: group.member_count,
        icon: group.kind === 'school' ? 'school' : 'mic',
    };
}

function toGroupView(group) {
    return {
        id: group.id,
        name: group.name,
        kind: group.kind,
        visibility: privacyLabel(group.privacy),
        organization: group.organization,
        memberCount: group.member_count,
        primaryHost: group.primary_host?.name ?? null,
        role: ROLE_VIEWS[group.privacy]?.[group.my_role] ?? 'member',
    };
}

// ---- Join with code ------------------------------------------------------------

/**
 * GET /api/groups/lookup?code= (docs/api-groups.md section 3) →
 * { id, name, privacy, member_count, primary_host, unit: { id, name } | null, join_as: 'staff' | 'member',
 *   join_mode: 'approval', logo_url, is_member, has_pending_request }
 * 404 when no open group or Unit has that code.
 */
export async function lookupGroupCode(code) {
    const { data } = await api.get('/api/groups/lookup', { params: { code } });
    return data;
}

/**
 * POST /api/groups/join { code } →
 * { status: 'requested', group_id }   (the Primary Host approves first)
 * { status: 'member', group_id }      (you're already in the group)
 */
export async function joinGroup(code) {
    const { data } = await api.post('/api/groups/join', { code });
    return data;
}

// ---- Create group --------------------------------------------------------------

/**
 * POST /api/groups (multipart: name, description, category, privacy, cover, …later steps) → { id }
 * 422: errors.name, errors.description, errors.category, errors.privacy, errors.cover
 * Sent once, from the last step of "Create group". Steps 2–5 aren't built yet.
 */
export async function createGroup(draft, cover) {
    if (USE_MOCK) return mock({ id: 'new-group' });
    const body = new FormData();
    Object.entries(draft).forEach(([key, value]) => body.append(key, value));
    if (cover) body.append('cover', cover);
    const { data } = await api.post('/api/groups', body);
    return data;
}

// ---- Mock helpers --------------------------------------------------------------

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}