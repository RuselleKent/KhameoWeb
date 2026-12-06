// A public group's activities, slots, Feed, submissions, Coach feedback, members and join requests
// (docs/api-public-groups.md, docs/api-members.md). Built in Laravel.
// Recording a take is the Brain's (docs/api-brain.md); here a take only shows once it's submitted.

import api from '../../lib/api';

// ---- Activities ----------------------------------------------------------------

/**
 * GET /api/groups/{id}/activities →
 * { member_count, max_slots, can_create, can_publish, can_manage_slots, activities: [PublicActivity] }
 * PublicActivity: { id, title, state: 'draft' | 'pending' | 'scheduled' | 'open' | 'locked' | 'published',
 *   approval, review_note, type, questions, think_seconds, answer_seconds, attempts, opens_at, due_at,
 *   results_published_at, slot_count, taken, waitlist, waitlist_enabled, submitted, no_attempt, claps,
 *   feedback_given, created_by, mine,
 *   my: { slot_number, waiting_position, attempts_used, submission_id, watching } }
 */
export async function getPublicActivities(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/activities`);
    return data;
}

/** GET /api/groups/{id}/activities/{activityId} → PublicActivity + { max_slots, release_at, can_edit, can_publish } */
export async function getPublicActivity(groupId, activityId) {
    const { data } = await api.get(`/api/groups/${groupId}/activities/${activityId}`);
    return data;
}

/**
 * POST /api/groups/{id}/activities (or PUT …/{activityId} to edit) →
 * { id, state }. `send: false` keeps it as a draft. A Coach's activity waits for a Host when the group asks.
 * 422: errors.title, errors.questions, errors["questions.0"], errors.slot_count, errors.due_at
 */
export async function savePublicActivity(groupId, activityId, form) {
    const body = {
        title: form.title,
        questions: form.questions,
        think_seconds: form.thinkSeconds,
        answer_seconds: form.answerSeconds,
        attempts: form.attempts,
        slot_count: form.slotCount,
        waitlist_enabled: form.waitlistEnabled,
        due_at: new Date(form.due).toISOString(),
        send: form.send,
    };
    const { data } = activityId
        ? await api.put(`/api/groups/${groupId}/activities/${activityId}`, body)
        : await api.post(`/api/groups/${groupId}/activities`, body);
    return data;
}

/** POST …/approve { note } → { id, state }. A Host or Co-Host publishes a Coach's activity. */
export async function publishPublicActivity(groupId, activityId, note) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/approve`, { note });
    return data;
}

/** POST …/request-changes { note } → { id, state }. Sends it back to the Coach. */
export async function sendBackPublicActivity(groupId, activityId, note) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/request-changes`, { note });
    return data;
}

/** POST …/publish-results → { id, state }. A closed activity's submissions go to the Feed. */
export async function postToFeed(groupId, activityId) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/publish-results`);
    return data;
}

// ---- Slots ---------------------------------------------------------------------

/**
 * GET /api/groups/{id}/activities/{activityId}/slots →
 * { activity: { id, title, type, state, questions, answer_seconds, due_at, release_at, slot_count, waitlist_enabled,
 *               results_published_at },
 *   member_count, max_slots, can_manage, can_publish,
 *   slots: [{ number, member: { id, name } | null, status: 'Submitted' | 'Draft' | 'No attempt yet' | null, joined_at }],
 *   waitlist: [{ id, name, joined_at }] }
 */
export async function getSlotBoard(groupId, activityId) {
    const { data } = await api.get(`/api/groups/${groupId}/activities/${activityId}/slots`);
    return data;
}

/** PUT …/slots { count } → the board. 422 errors.count. */
export async function resizeSlots(groupId, activityId, count) {
    const { data } = await api.put(`/api/groups/${groupId}/activities/${activityId}/slots`, { count });
    return data;
}

/** POST …/slots/{number}/release → the board. The first person on the waitlist gets the slot. */
export async function releaseSlot(groupId, activityId, number) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/slots/${number}/release`);
    return data;
}

/** POST …/waitlist/promote → the board. The first in line gets an open slot (or a new one). */
export async function promoteFromWaitlist(groupId, activityId) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/waitlist/promote`);
    return data;
}

/** POST …/join → PublicActivity (your slot, or your place on the waitlist). */
export async function joinActivity(groupId, activityId) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/join`);
    return data;
}

/** DELETE …/join → 204. Gives your slot back (not after you submitted). */
export async function leaveActivity(groupId, activityId) {
    await api.delete(`/api/groups/${groupId}/activities/${activityId}/join`);
}

/** POST or DELETE …/watch → 204. "Notify me" when it opens. */
export async function setWatching(groupId, activityId, watching) {
    if (watching) await api.post(`/api/groups/${groupId}/activities/${activityId}/watch`);
    else await api.delete(`/api/groups/${groupId}/activities/${activityId}/watch`);
}

// ---- Feed and your submissions -------------------------------------------------

/**
 * GET /api/groups/{id}/feed?activity=&sort=newest|oldest&page= →
 * { activities: [{ id, title, published_at, posts }],
 *   posts: [{ id, name, mine, slot, activity_id, activity, published_at, prompt, duration_seconds, claps, clapped }],
 *   total, page, per_page }
 */
export async function getFeed(groupId, { activity = null, sort = 'newest', page = 1 } = {}) {
    const { data } = await api.get(`/api/groups/${groupId}/feed`, { params: { activity, sort, page } });
    return data;
}

/** POST / DELETE /api/groups/{id}/feed/{submissionId}/clap → { claps, clapped } */
export async function setClap(groupId, submissionId, clapped) {
    const { data } = clapped
        ? await api.post(`/api/groups/${groupId}/feed/${submissionId}/clap`)
        : await api.delete(`/api/groups/${groupId}/feed/${submissionId}/clap`);
    return data;
}

/**
 * GET /api/groups/{id}/my-submissions →
 * { submissions: [{ id, activity_id, title, type, slot, submitted_at, duration_seconds, claps, published, feedback_received }] }
 */
export async function getMySubmissions(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/my-submissions`);
    return data;
}

/** GET /api/groups/{id}/my-submissions/{submissionId} → summary + { prompt, questions, feedback: { text, coach, sent_at } | null } */
export async function getMySubmission(groupId, submissionId) {
    const { data } = await api.get(`/api/groups/${groupId}/my-submissions/${submissionId}`);
    return data;
}

// ---- Coach feedback ------------------------------------------------------------

/**
 * GET /api/groups/{id}/feedback-queue?activity= →
 * { activities: [{ id, title, state, due_at, submitted, to_give, slot_count, taken }],
 *   activity: { id, title, questions } | null,
 *   rows: [{ id, member, slot, submitted_at, duration_seconds, prompt, feedback, feedback_at }],
 *   given_total, max_length }
 */
export async function getFeedbackQueue(groupId, activityId = null) {
    const { data } = await api.get(`/api/groups/${groupId}/feedback-queue`, { params: { activity: activityId } });
    return data;
}

/** PUT /api/groups/{id}/submissions/{submissionId}/feedback { text } → { id, feedback, feedback_at }. 422 errors.text. */
export async function giveFeedback(groupId, submissionId, text) {
    const { data } = await api.put(`/api/groups/${groupId}/submissions/${submissionId}/feedback`, { text });
    return data;
}

// ---- Members and join requests -------------------------------------------------

/**
 * GET /api/groups/{id}/members?role=&search=&status=&joined=&activity=&sort=&page=&per_page=
 * Primary Host / Co-Host: { view: 'list', can_manage, counts: { all, primary_host, co_host, coach, member },
 *   join_requests, months: ['2026-11', …], rows: [Row], total, page, per_page }
 *   Row: { id, name, email (Primary Host only), you, role, status, joined_at, activities, slot, last_active_at }
 * Coach: { view: 'slots', activities: [{ id, title, members: [{ name, slot, slot_status, feedback }] }] }
 */
export async function getPublicMembers(groupId, query = {}) {
    const { data } = await api.get(`/api/groups/${groupId}/members`, { params: query });
    return data;
}

/**
 * GET /api/groups/{id}/members/{memberId} → Row + { bio, joined_through, current_slots, waitlists, stats,
 *   history: [{ activity_id, activity, due_at, slot, waiting, status, reactions, feedback }], can_manage }
 */
export async function getPublicMember(groupId, memberId) {
    const { data } = await api.get(`/api/groups/${groupId}/members/${memberId}`);
    return data;
}

/** PATCH …/members/{memberId} { role: 'co_host' | 'coach' | 'member' } → the member */
export async function changeMemberRole(groupId, memberId, role) {
    const { data } = await api.patch(`/api/groups/${groupId}/members/${memberId}`, { role });
    return data;
}

/** POST …/members/{memberId}/suspend or …/reinstate → the member */
export async function setMemberSuspended(groupId, memberId, suspended) {
    const { data } = await api.post(`/api/groups/${groupId}/members/${memberId}/${suspended ? 'suspend' : 'reinstate'}`);
    return data;
}

/** DELETE …/members/{memberId} → 204 */
export async function removeMember(groupId, memberId) {
    await api.delete(`/api/groups/${groupId}/members/${memberId}`);
}

/** GET /api/groups/{id}/join-requests → { invite_link, invite_link_active, requests: [{ id, name, email, message, sent_at }] } */
export async function getPublicJoinRequests(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/join-requests`);
    return data;
}
