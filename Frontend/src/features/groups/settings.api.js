// History & settings of a group, for its Primary Host (docs/api-group-settings.md). Built in Laravel.
// Private and public groups share these endpoints; `rules` in getAccess() holds the rules of that kind of group.

import api from '../../lib/api';

// ---- Group profile -------------------------------------------------------------

/**
 * GET /api/groups/{id}/profile →
 * { name, tagline, description, category, categories, cover_url, logo_url, privacy, kind, member_count,
 *   updated_at, updated_by }
 */
export async function getProfile(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/profile`);
    return data;
}

/**
 * POST /api/groups/{id}/profile (multipart) → the saved profile.
 * `images`: { cover?: File, logo?: File, removeCover?: true, removeLogo?: true }.
 * 422: errors.name, errors.tagline, errors.description, errors.category, errors.cover, errors.logo
 */
export async function saveProfile(groupId, profile, images = {}) {
    const body = new FormData();
    ['name', 'tagline', 'description', 'category'].forEach((field) => body.append(field, profile[field] ?? ''));
    if (images.cover) body.append('cover', images.cover);
    if (images.logo) body.append('logo', images.logo);
    if (images.removeCover) body.append('remove_cover', '1');
    if (images.removeLogo) body.append('remove_logo', '1');
    const { data } = await api.post(`/api/groups/${groupId}/profile`, body);
    return data;
}

// ---- Settings menu -------------------------------------------------------------

/** GET /api/groups/{id}/settings/summary → { profile_updated_at, welcome_updated_at, access_updated_at, history_count } */
export async function getSettingsSummary(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/settings/summary`);
    return data;
}

// ---- Welcome screen ------------------------------------------------------------

/** GET /api/groups/{id}/welcome → { enabled, title, message, rules: [{ id, text }], mustAgree, reagreeOnChange, updated_at } */
export async function getWelcomeScreen(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/welcome`);
    return data;
}

/** PUT /api/groups/{id}/welcome { …same fields } → the saved welcome screen. 422: errors.title, errors.rules */
export async function saveWelcomeScreen(groupId, welcome) {
    const { data } = await api.put(`/api/groups/${groupId}/welcome`, welcome);
    return data;
}

/** POST /api/groups/{id}/welcome/agree → 204. A member agrees to the welcome screen's rules. */
export async function agreeToWelcome(groupId) {
    await api.post(`/api/groups/${groupId}/welcome/agree`);
}

// ---- Access --------------------------------------------------------------------

/**
 * GET /api/groups/{id}/access → { staff_link: { url, code, active }, joining, rules, updated_at }
 * rules (private): unit_links_need_approval, invite_by_account, members_see_list, co_host_approve_requests,
 *                  co_host_post_announcements, co_host_create_activities, co_host_view_submissions
 * rules (public):  listed_in_discover, invite_link_admits, default_slots, co_host_manages_slots,
 *                  coach_questions_need_publishing
 */
export async function getAccess(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/access`);
    return data;
}

/** POST /api/groups/{id}/staff-link → access with a new link (the old one stops working) */
export async function replaceStaffLink(groupId) {
    const { data } = await api.post(`/api/groups/${groupId}/staff-link`);
    return data;
}

/** PATCH /api/groups/{id}/staff-link { active } → access (turn the link off or back on) */
export async function setStaffLinkActive(groupId, active) {
    const { data } = await api.patch(`/api/groups/${groupId}/staff-link`, { active });
    return data;
}

/** PATCH /api/groups/{id}/access { rules: { …one or more } } → access */
export async function updateJoiningRules(groupId, rules) {
    const { data } = await api.patch(`/api/groups/${groupId}/access`, { rules });
    return data;
}

// ---- Danger zone ---------------------------------------------------------------

/**
 * GET /api/groups/{id}/danger →
 * { group_name, deletion: { requested_at, deletes_at } | null,
 *   transfers: [{ id, host: { id, name }, status: 'waiting' | 'declined', my_role }],
 *   candidates: [{ id, name, role }]   (verified Hosts in the group who can become Primary Host) }
 */
export async function getDangerZone(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/danger`);
    return data;
}

/** POST /api/groups/{id}/deletion → danger zone with `deletion` set (deleted after a 14-day wait) */
export async function requestDeletion(groupId) {
    const { data } = await api.post(`/api/groups/${groupId}/deletion`);
    return data;
}

/** DELETE /api/groups/{id}/deletion → danger zone with `deletion` back to null */
export async function cancelDeletion(groupId) {
    const { data } = await api.delete(`/api/groups/${groupId}/deletion`);
    return data;
}

/**
 * POST /api/groups/{id}/transfers { host_id, my_role, confirm_name } → danger zone with the new request
 * my_role: 'co_host' | 'coach' | 'member' | 'leave'. 422: errors.confirm_name when the name doesn't match.
 */
export async function requestTransfer(groupId, { hostId, myRole, confirmName }) {
    const { data } = await api.post(`/api/groups/${groupId}/transfers`, {
        host_id: hostId,
        my_role: myRole,
        confirm_name: confirmName,
    });
    return data;
}

/** DELETE /api/groups/{id}/transfers/{transferId} → danger zone without that request */
export async function cancelTransfer(groupId, transferId) {
    const { data } = await api.delete(`/api/groups/${groupId}/transfers/${transferId}`);
    return data;
}

/** POST /api/groups/{id}/transfers/{transferId}/accept → 204. You become the Primary Host. */
export async function acceptTransfer(groupId, transferId) {
    await api.post(`/api/groups/${groupId}/transfers/${transferId}/accept`);
}

/** POST /api/groups/{id}/transfers/{transferId}/decline → 204 */
export async function declineTransfer(groupId, transferId) {
    await api.post(`/api/groups/${groupId}/transfers/${transferId}/decline`);
}

// ---- All history ---------------------------------------------------------------

/**
 * GET /api/groups/{id}/history?type=&actor=&days=&page= →
 * { events: [{ id, at, type, text, target: { label, url } | null, after, actor }], total, page, per_page, actors: [name] }
 * type: 'all' | 'members' | 'activities' | 'settings'. actor: a name, 'System' or 'anyone'. days: 7 | 30 | 90 | 'all'.
 * The text reads "{text} {target}{after}", e.g. "Approved" + "Nina Gomez" + " into BSIT 4-A".
 */
export async function getHistory(groupId, { type = 'all', actor = 'anyone', days = 30, page = 1 }) {
    const { data } = await api.get(`/api/groups/${groupId}/history`, { params: { type, actor, days, page } });
    return data;
}
