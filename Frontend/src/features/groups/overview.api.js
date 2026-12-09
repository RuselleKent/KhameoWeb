// A group's Overview and Analytics for the people who run it (docs/api-overview.md). Built in Laravel.

import api from '../../lib/api';

/**
 * GET /api/groups/{id}/overview. Its shape depends on your role:
 * - Primary Host (private): { stats, attention: [{ id, label, count, tone, action, to }], changes: [{ id, text, at }] }
 * - Co-Host (private): { permissions: [{ label, allowed }], stats, attention: [{ id, label, status, action, to }],
 *                        announcements: [{ id, author, audience, body, created_at }], can_post }
 * - Primary Host / Co-Host (public): { stats, attention, permissions, team: [{ name, role }], activities }
 * `stats` is a list of { label, value, note?, highlight? }; `to` is a page under /groups/{id}.
 */
export async function getOverview(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/overview`);
    return data;
}

/**
 * GET /api/groups/{id}/analytics
 * Private (Primary Host, Co-Host, Coach; staff see their Units):
 *   { scope: 'group' | 'units', stats, units: [{ id, name, members, coach, co_host, content, delivery, structure,
 *     engagement, average, completion }], grading: [{ activity_id, activity, unit_id, unit, state, submitted, expected,
 *     graded, result: 'published' | 'ready' | 'blocked' | 'waiting', published_at }],
 *     factors: { units: [name], rows: [{ factor, overall, scores: [n | null] }] }, staff: [{ name, grades, changed_ai }] }
 * Public (Primary Host, Co-Host): { stats, activities: [{ id, activity, state, slots, submitted, reactions, feedback }] }
 */
export async function getAnalytics(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/analytics`);
    return data;
}

/** POST /api/groups/{id}/activities/publish-ready → { published }. Publishes every Unit result that's fully graded. */
export async function publishReadyResults(groupId) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/publish-ready`);
    return data;
}
