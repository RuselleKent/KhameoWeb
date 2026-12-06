// The Groups list, one group's header, joining, creating and leaving a group (docs/api-groups.md). Built in Laravel.

import api from '../../lib/api';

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
 *   coverUrl, logoUrl, permissions, transferForMe, welcome, deletesAt }, where `role` is the role view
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

// ---- Create group --------------------------------------------------------------

/**
 * POST /api/groups (multipart: name, description, category, privacy, kind, organization, cover) → { id }
 * 403 when you aren't a verified Host.
 * 422: errors.name, errors.description, errors.category, errors.privacy, errors.kind, errors.organization, errors.cover
 */
export async function createGroup(draft, cover) {
    const body = new FormData();
    ['name', 'description', 'category', 'privacy', 'kind', 'organization'].forEach((field) =>
        body.append(field, draft[field] ?? ''),
    );
    if (cover) body.append('cover', cover);
    const { data } = await api.post('/api/groups', body);
    return data;
}
