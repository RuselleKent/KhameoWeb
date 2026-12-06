// A private-group Member's own pages (docs/api-member-unit.md). Built in Laravel.
// One activity's page is getActivity() in activities.api.js (it answers the Member's version).

import api from '../../lib/api';

/**
 * GET /api/groups/{id}/my-unit →
 * { unit: { id, name, code, members, coach, co_host, primary_host }, stats,
 *   activities: [MemberCard], leaderboard: [{ rank, name, score, you }],
 *   coach_feedback: { activity, score, text, by } | null, coming_up: [{ id, date, title, status }],
 *   announcements: [{ id, author, audience, body, created_at }] }
 * MemberCard: { id, title, state, type, opens_at, due_at, attempts, results_published,
 *               my_status: 'upcoming' | 'not_started' | 'submitted' | 'graded' | 'missed', my_score, my_submitted_at }
 */
export async function getMyUnit(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/my-unit`);
    return data;
}

/** GET /api/groups/{id}/leaderboard → { unit, boards: [{ id, label, rows: [{ rank, name, score, you }] }] } */
export async function getUnitLeaderboard(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/leaderboard`);
    return data;
}

/**
 * GET /api/groups/{id}/my-progress →
 * { average, graded, total, rank, ranked, unit, strongest: { pillar, score } | null, weakest,
 *   rows: [{ id, activity, due_at, scores: { content, delivery, structure, engagement, custom } | null, final,
 *            status: 'published' | 'grading' | 'open' | 'missed', state, submitted }],
 *   factors: [{ name, score }] }
 */
export async function getMyProgress(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/my-progress`);
    return data;
}
