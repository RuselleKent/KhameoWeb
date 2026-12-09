// The Groups list, one group's header, joining, creating and leaving a group (docs/api-groups.md). Built in Laravel.

import api from '../../lib/api';
import { apiError, validationError, wait } from '../../mockdata/mockServer';
import { PUBLIC_GROUPS } from '../../mockdata/publicGroups';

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
 * { id, name, tagline, kind, privacy, visibility, organization, memberCount, primaryHost, role, myRole,
 *   coverUrl, logoUrl, permissions, transferForMe, welcome, deletesAt, launch }, where `role` is the role view
 * ('host', 'cohost', 'coach', 'unitMember', 'publicHost', 'publicCohost', 'publicCoach' or 'member').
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
        logoUrl: group.logo_url,
    };
}

function toGroupView(group) {
    return {
        id: group.id,
        name: group.name,
        tagline: group.tagline,
        kind: group.kind,
        privacy: group.privacy,
        visibility: privacyLabel(group.privacy),
        organization: group.organization,
        memberCount: group.member_count,
        primaryHost: group.primary_host?.name ?? null,
        role: ROLE_VIEWS[group.privacy]?.[group.my_role] ?? 'member',
        myRole: group.my_role,
        coverUrl: group.cover_url,
        logoUrl: group.logo_url,
        permissions: group.permissions ?? {},
        transferForMe: group.transfer_for_me ?? null,
        welcome: group.welcome ?? null,
        deletesAt: group.deletes_at ?? null,
        launch: toLaunch(group),
    };
}

// Members a public group needs (besides its Primary Host) before it's listed in Explore (section 9).
export const LAUNCH_MEMBERS = 20;

/**
 * A public group's launch progress: { required, joined, launched }, or null for a private group.
 * Reads `launch` when the API sends it (docs/api-groups.md section 2); until then it counts from member_count.
 */
function toLaunch(group) {
    if (group.privacy !== 'public') return null;
    const required = group.launch?.required_members ?? LAUNCH_MEMBERS;
    const joined = group.launch?.joined_members ?? Math.max(0, (group.member_count ?? 1) - 1);
    const launched = group.launch ? Boolean(group.launch.launched_at) : joined >= required;
    return { required, joined, launched };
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
 * POST /api/groups/join { code, message? } →
 * { status: 'requested', group_id }   (the Primary Host approves first)
 * { status: 'member', group_id }      (you're in: already a member, or the Unit lets people in right away)
 */
export async function joinGroup(code, message = null) {
    const { data } = await api.post('/api/groups/join', { code, message });
    return data;
}

/** DELETE /api/groups/{id}/membership → 204. 409 for the Primary Host (they transfer the group first). */
export async function leaveGroup(groupId) {
    await api.delete(`/api/groups/${groupId}/membership`);
}

// ---- Explore public groups -----------------------------------------------------
// Not built in Laravel yet (docs/api-groups.md section 9). While USE_MOCK_EXPLORE is true these answer from
// src/mockdata/publicGroups.js (requests last until the page reloads). Set it to false once the endpoints exist.

export const USE_MOCK_EXPLORE = true;

let mockPublicGroups = null;

function mockGroups() {
    mockPublicGroups ??= structuredClone(PUBLIC_GROUPS);
    return mockPublicGroups;
}

function mockCategories(groups) {
    return [...new Set(groups.map((group) => group.category))];
}

/**
 * GET /api/groups/explore → { groups: [ExploreGroup], categories: [string] }
 * ExploreGroup: { id, name, tagline, category, kind, organization, cover_url, logo_url, member_count,
 *                 primary_host, open_activities, has_pending_request }
 */
export async function getPublicGroups() {
    if (USE_MOCK_EXPLORE) {
        await wait(500);
        const groups = structuredClone(mockGroups());
        return { groups, categories: mockCategories(groups) };
    }
    const { data } = await api.get('/api/groups/explore');
    return data;
}

/** POST /api/groups/{id}/join-request { message? } → { status: 'requested' | 'member', group_id } */
export async function requestToJoin(groupId, message = '') {
    if (USE_MOCK_EXPLORE) {
        await wait(600);
        const group = mockGroups().find((item) => item.id === groupId);
        if (!group) throw apiError(404, { message: 'Not found.' });
        if (message.length > 300) {
            throw validationError('The message is too long.', { message: ['Keep it under 300 characters.'] });
        }
        group.has_pending_request = true;
        return { status: 'requested', group_id: groupId };
    }
    const { data } = await api.post(`/api/groups/${groupId}/join-request`, { message: message || null });
    return data;
}

/** DELETE /api/groups/{id}/join-request → 204. 409 when the Host already decided. */
export async function cancelJoinRequest(groupId) {
    if (USE_MOCK_EXPLORE) {
        await wait(400);
        const group = mockGroups().find((item) => item.id === groupId);
        if (group) group.has_pending_request = false;
        return;
    }
    await api.delete(`/api/groups/${groupId}/join-request`);
}

// ---- Create group --------------------------------------------------------------

/**
 * POST /api/groups (multipart: name, description, category, privacy, organization, cover) → { id }
 * The API sets kind from privacy. 403 for a private group when you aren't a verified Host.
 * 422: errors.name, errors.description, errors.category, errors.privacy, errors.organization, errors.cover
 */
export async function createGroup(draft, cover) {
    const body = new FormData();
    ['name', 'description', 'category', 'privacy', 'organization'].forEach((field) =>
        body.append(field, draft[field] ?? ''),
    );
    if (cover) body.append('cover', cover);
    const { data } = await api.post('/api/groups', body);
    return data;
}
