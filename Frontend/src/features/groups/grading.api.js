// Grading in a private group (docs/api-grading.md): the Review queue and one submission. Built in Laravel.
// The recording and the AI draft come from the Brain service (docs/api-brain.md).

import api from '../../lib/api';

/**
 * GET /api/groups/{id}/review-queue →
 * { stats, units: [{ id, label, count }],
 *   queue: [{ id, member, activity, unit_id, unit, submitted_at, ai_score, flag }],
 *   attention: [{ name, reason }], activities: [{ id, title, due_at, state, submitted, expected, graded }] }
 */
export async function getReviewQueue(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/review-queue`);
    return data;
}

/**
 * GET /api/groups/{id}/submissions/{submissionId} →
 * { id, group, member, unit, activity: { id, title, type, due_at }, attempt, attempts, submitted_at, status, prompt,
 *   duration_seconds, time_limit_minutes, telemetry: [{ label, value, note, warn }], transcript: [{ time, text }],
 *   ai_score, criteria: [{ id, label, weight, ai, yours, custom }], notes: [{ time, text }], feedback,
 *   final_score, graded_by, graded_at, locked, previous_id, next_id }
 */
export async function getSubmission(groupId, submissionId) {
    const { data } = await api.get(`/api/groups/${groupId}/submissions/${submissionId}`);
    return data;
}

/**
 * PUT /api/groups/{id}/submissions/{submissionId}/grade { scores: { [criterionId]: n }, notes, feedback, submit }
 * → the submission. `submit: false` saves a draft. 422 errors.scores (a custom criterion has no score),
 * 409 when the results are already published.
 */
export async function saveGrade(groupId, submissionId, { scores, notes, feedback, submit }) {
    const { data } = await api.put(`/api/groups/${groupId}/submissions/${submissionId}/grade`, {
        scores,
        notes,
        feedback,
        submit,
    });
    return data;
}
