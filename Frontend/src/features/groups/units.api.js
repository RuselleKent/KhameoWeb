// A private group's Units and staff assignments (docs/api-units.md). Built in Laravel.

import api from '../../lib/api';

/**
 * GET /api/groups/{id}/units?status=current|archived → { units: [Unit], archived_count }
 * Unit: { id, name, description, code, join_link, status: 'active' | 'closed' | 'archived', created_at,
 *         member_count, coaches: [name], co_hosts: [name], pending_requests }
 */
export async function getUnits(groupId, status = 'current') {
    const { data } = await api.get(`/api/groups/${groupId}/units`, { params: { status } });
    return data;
}

/** POST /api/groups/{id}/units { name, description } → UnitDetail. 422 errors.name. */
export async function createUnit(groupId, unit) {
    const { data } = await api.post(`/api/groups/${groupId}/units`, unit);
    return data;
}

/**
 * GET /api/groups/{id}/units/{unitId} →
 * UnitDetail: { id, name, description, code, join_link, status, created_at,
 *               members: [{ id, name, joined_at }], staff: [{ id, name, role }], requests: [JoinRequest] }
 */
export async function getUnit(groupId, unitId) {
    const { data } = await api.get(`/api/groups/${groupId}/units/${unitId}`);
    return data;
}

/** PATCH /api/groups/{id}/units/{unitId} { name?, description?, status? } → UnitDetail. */
export async function updateUnit(groupId, unitId, changes) {
    const { data } = await api.patch(`/api/groups/${groupId}/units/${unitId}`, changes);
    return data;
}

/** PUT /api/groups/{id}/units/{unitId}/staff { member_ids } → UnitDetail. */
export async function setUnitStaff(groupId, unitId, memberIds) {
    const { data } = await api.put(`/api/groups/${groupId}/units/${unitId}/staff`, { member_ids: memberIds });
    return data;
}

/** DELETE /api/groups/{id}/units/{unitId}/members/{memberId} → 204. A Member also leaves the group. */
export async function removeUnitMember(groupId, unitId, memberId) {
    await api.delete(`/api/groups/${groupId}/units/${unitId}/members/${memberId}`);
}

/**
 * GET /api/groups/{id}/staff → { units: [{ id, name }], staff: [{ id, name, role, unit_ids }] }
 * Every Co-Host and Coach, and the Units they look after.
 */
export async function getStaffAssignments(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/staff`);
    return data;
}

/** PUT /api/groups/{id}/staff { assignments: [{ member_id, unit_ids }] } → same shape as getStaffAssignments. */
export async function saveStaffAssignments(groupId, assignments) {
    const { data } = await api.put(`/api/groups/${groupId}/staff`, { assignments });
    return data;
}