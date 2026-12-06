// A private group's announcements (docs/api-announcements.md). Built in Laravel.

import api from '../../lib/api';

/**
 * GET /api/groups/{id}/announcements →
 * { can_post, audiences: [{ unit_ids, label }],
 *   announcements: [{ id, author: { name, role }, mine, audience, unit_ids, body, pinned, locked, created_at,
 *                     seen, total, can_manage }] }
 * Pinned first, then newest. Opening it marks what you see as read.
 */
export async function getAnnouncements(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/announcements`);
    return data;
}

/** POST /api/groups/{id}/announcements { body, unit_ids, pinned } → the announcement. 422 errors.body / errors.unit_ids. */
export async function postAnnouncement(groupId, { body, unitIds, pinned = false }) {
    const { data } = await api.post(`/api/groups/${groupId}/announcements`, { body, unit_ids: unitIds, pinned });
    return data;
}

/** PATCH /api/groups/{id}/announcements/{announcementId} { pinned?, locked? } → the announcement. */
export async function updateAnnouncement(groupId, announcementId, changes) {
    const { data } = await api.patch(`/api/groups/${groupId}/announcements/${announcementId}`, changes);
    return data;
}

/** DELETE /api/groups/{id}/announcements/{announcementId} → 204 */
export async function removeAnnouncement(groupId, announcementId) {
    await api.delete(`/api/groups/${groupId}/announcements/${announcementId}`);
}
