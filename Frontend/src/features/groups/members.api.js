// Members & hosts, join requests, and the Members tab of Co-Hosts and Coaches (docs/api-groups.md sections 4–5,
// docs/api-members.md section 1). Built in Laravel.

import api from '../../lib/api';

/**
 * GET /api/groups/{id}/staff-invite →
 * { invite_link, invite_code, invite_link_active, requests: [JoinRequest], units: [{ id, name, code, status }] }
 * JoinRequest: { id, name, email, unit: { id, name } | null, sent_at }
 */
export async function getStaffInvite(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/staff-invite`);
    return data;
}

/**
 * POST /api/groups/{id}/join-requests/{requestId}/approve → { member_id, role }
 * Staff requests send { role: 'co_host' | 'coach', unit_ids: [..] } (422 errors.role / errors.unit_ids).
 * Unit requests send nothing. 409 when someone already handled it.
 */
export async function approveJoinRequest(groupId, requestId, choice = {}) {
    const { data } = await api.post(`/api/groups/${groupId}/join-requests/${requestId}/approve`, choice);
    return data;
}

/** POST /api/groups/{id}/join-requests/{requestId}/decline → 204. 409 when someone already handled it. */
export async function declineJoinRequest(groupId, requestId) {
    await api.post(`/api/groups/${groupId}/join-requests/${requestId}/decline`);
}
/**
 * GET /api/groups/{id}/members (Co-Host or Coach of a private group) →
 * { can_approve, units: [{ id, name, code, members: [{ id, name, joined_at, done, total, average }],
 *                          requests: [JoinRequest] }] }
 */
export async function getStaffMembers(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/members`);
    return data;
}
