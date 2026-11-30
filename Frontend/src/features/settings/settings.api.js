// Every request the Settings pages make, in one place.
// While USE_MOCK is true, each function answers from the in-memory sample data at the bottom of this file
// (changes last until the page is reloaded). Set USE_MOCK to false once the Laravel endpoints exist:
// the pages don't change, because each function already returns the response body in its final shape.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 300;

// ---- Profile -------------------------------------------------------------------
// The profile is the signed-in user, so these return the updated user object.
// The page passes it to setUser() from useAuth, which also updates the sidebar.

/** PATCH /api/user/profile { name, display_name, bio } → user. 422: errors.name, errors.display_name, errors.bio */
export async function updateProfile(user, changes) {
    if (USE_MOCK) return mock({ ...user, ...changes, profile_updated_at: new Date().toISOString() });
    const { data } = await api.patch('/api/user/profile', changes);
    return data;
}

/** POST /api/user/avatar (multipart: avatar) → user. 422: errors.avatar (type or size). */
export async function uploadAvatar(user, file) {
    if (USE_MOCK) return mock({ ...user, avatar_url: URL.createObjectURL(file) });
    const body = new FormData();
    body.append('avatar', file);
    const { data } = await api.post('/api/user/avatar', body);
    return data;
}

/** DELETE /api/user/avatar → user. */
export async function removeAvatar(user) {
    if (USE_MOCK) return mock({ ...user, avatar_url: null });
    const { data } = await api.delete('/api/user/avatar');
    return data;
}

// ---- Account status (right column) ---------------------------------------------

/** GET /api/user/summary → { member_since, groups_count } */
export async function getAccountSummary() {
    if (USE_MOCK) return mock({ member_since: store.memberSince, groups_count: store.groups.length });
    const { data } = await api.get('/api/user/summary');
    return data;
}

// ---- Roles and audiences -------------------------------------------------------

/** GET /api/user/practice-roles → { roles: [{ id, name, audiences: [{ id, name, selected }] }] } */
export async function getPracticeRoles() {
    if (USE_MOCK) return mock({ roles: store.roles });
    const { data } = await api.get('/api/user/practice-roles');
    return data;
}

/** PUT /api/user/practice-roles { roles } → { roles }. New roles and audiences have no id yet (id: null). */
export async function savePracticeRoles(roles) {
    if (USE_MOCK) {
        store.roles = roles.map((role) => ({
            ...role,
            id: role.id ?? newId('role'),
            audiences: role.audiences.map((audience) => ({ ...audience, id: audience.id ?? newId('aud') })),
        }));
        return mock({ roles: store.roles });
    }
    const { data } = await api.put('/api/user/practice-roles', { roles });
    return data;
}

// ---- Account and security ------------------------------------------------------

/** GET /api/user/security → { password_changed_at, google: { connected, email } } */
export async function getSecurity() {
    if (USE_MOCK) return mock(store.security);
    const { data } = await api.get('/api/user/security');
    return data;
}

/**
 * PUT /api/user/password { current_password, password, password_confirmation } → { password_changed_at }.
 * 422: errors.current_password (wrong) or errors.password (too weak / doesn't match).
 */
export async function changePassword(fields) {
    if (USE_MOCK) {
        if (fields.current_password !== MOCK_PASSWORD) {
            return mockError({ current_password: ['That isn’t your current password.'] });
        }
        store.security = { ...store.security, password_changed_at: new Date().toISOString() };
        return mock({ password_changed_at: store.security.password_changed_at });
    }
    const { data } = await api.put('/api/user/password', fields);
    return data;
}

/** DELETE /api/user/google → { google: { connected: false, email: null } } */
export async function disconnectGoogle() {
    if (USE_MOCK) {
        store.security = { ...store.security, google: { connected: false, email: null } };
        return mock({ google: store.security.google });
    }
    const { data } = await api.delete('/api/user/google');
    return data;
}

/** DELETE /api/user → 204. The page signs the user out afterwards. */
export async function deleteAccount() {
    if (USE_MOCK) return mock(null);
    await api.delete('/api/user');
    return null;
}

// ---- Group access --------------------------------------------------------------

/**
 * GET /api/user/groups → { groups: [{ id, name, privacy, role, status, joined_via }], verification }
 * `status`: 'active' | 'verification_pending'. `verification`: null, or the steps of the open host verification.
 */
export async function getGroupAccess() {
    if (USE_MOCK) return mock({ groups: store.groups, verification: store.verification });
    const { data } = await api.get('/api/user/groups');
    return data;
}

/** DELETE /api/groups/:id/membership → 204. */
export async function leaveGroup(groupId) {
    if (USE_MOCK) {
        store.groups = store.groups.filter((group) => group.id !== groupId);
        if (store.verification?.group_id === groupId) store.verification = null;
        return mock(null);
    }
    await api.delete(`/api/groups/${groupId}/membership`);
    return null;
}

// ---- Notifications -------------------------------------------------------------

/** GET /api/user/notification-settings → { rehearsal_reminders, feedback_ready, group_announcements } */
export async function getNotificationSettings() {
    if (USE_MOCK) return mock(store.notifications);
    const { data } = await api.get('/api/user/notification-settings');
    return data;
}

/** PATCH /api/user/notification-settings { [key]: boolean } → the same object as GET. */
export async function updateNotificationSetting(key, value) {
    if (USE_MOCK) {
        store.notifications = { ...store.notifications, [key]: value };
        return mock(store.notifications);
    }
    const { data } = await api.patch('/api/user/notification-settings', { [key]: value });
    return data;
}

// ---- Mock helpers --------------------------------------------------------------

/** Resolves with a copy of `value` after a short delay, like a real request. */
function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

/** Rejects like a Laravel 422, so pages can read `error.response.data.errors`. */
function mockError(errors) {
    return new Promise((_, reject) =>
        setTimeout(() => reject({ response: { status: 422, data: { errors } } }), MOCK_DELAY_MS),
    );
}

function newId(prefix) {
    return `${prefix}-${crypto.randomUUID()}`;
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample data the mock answers with. Replace by turning USE_MOCK off.
// ---------------------------------------------------------------------------

// The current password the mock accepts in "Change password".
const MOCK_PASSWORD = 'password';

const audiences = (names, selected) =>
    names.map((name, index) => ({ id: `aud-${name}`, name, selected: selected.includes(index) }));

const store = {
    memberSince: '2026-10-03T08:00:00Z',
    roles: [
        {
            id: 'role-student',
            name: 'Student',
            audiences: audiences(
                [
                    'Thesis defense panel',
                    'Adviser',
                    'Classmates',
                    'Professors',
                    'Department faculty',
                    'Org members',
                    'Scholarship committee',
                    'Internship interviewers',
                    'Student council',
                    'Online class',
                ],
                [0, 1, 2, 3, 5, 7],
            ),
        },
        {
            id: 'role-va',
            name: 'Social Media VA',
            audiences: audiences(['Clients', 'Agency leads', 'Discovery calls', 'Team standups'], [0, 2]),
        },
        {
            id: 'role-marketing',
            name: 'Online Marketing Speaker',
            audiences: audiences(['Webinar attendees', 'Small business owners', 'Live sellers'], [0, 1]),
        },
    ],
    security: {
        password_changed_at: '2026-08-14T08:00:00Z',
        google: { connected: true, email: 'jane.cruz@aclc.edu.ph' },
    },
    groups: [
        {
            id: 'aclc-speech-center',
            name: 'ACLC Speech Center',
            privacy: 'Private',
            role: 'Host',
            status: 'verification_pending',
            joined_via: 'Created by you',
        },
        {
            id: 'open-mic-mondays',
            name: 'Open Mic Mondays',
            privacy: 'Public',
            role: 'Participant',
            status: 'active',
            joined_via: 'Public directory',
        },
    ],
    verification: {
        group_id: 'aclc-speech-center',
        group_name: 'ACLC Speech Center',
        steps: [
            { label: 'School email verified', state: 'done' },
            { label: 'Upload authorization letter', state: 'in_progress' },
            { label: 'Khameo review · 1–2 days', state: 'todo' },
        ],
    },
    notifications: {
        rehearsal_reminders: true,
        feedback_ready: true,
        group_announcements: false,
    },
};