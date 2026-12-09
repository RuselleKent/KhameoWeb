// A private group's activities (docs/api-activities.md). Built in Laravel. The Primary Host sees every Unit;
// Co-Hosts and Coaches their own Units (a Coach's new activities wait for approval); Members their Unit's
// activities with their own status. Public groups use public.api.js.
// Recording a take and the AI score come from the Brain service (docs/api-brain.md).

import api from '../../lib/api';
import { DEFAULT_PILLARS, createInitialActivity, fromIso, toIso } from './pages/activity/activitySetup';

/**
 * GET /api/groups/{id}/activities →
 * { units: [{ id, name, code, status, member_count, coaches, open_activities, completion }],
 *   activities: [{ id, title, state, type, delivery_method, opens_at, due_at, units: [{ id, name, results_published }],
 *                  expected, submitted, finalized, average }] }
 * state: 'scheduled' | 'open' | 'locked' | 'published' | 'cancelled'.
 */
export async function getActivities(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/activities`);
    return data;
}

/** GET /api/groups/{id}/activity-setup → { group: { id, name }, units: [...], templates: [{ id, title, created_at }], needs_approval } */
export async function getActivitySetup(groupId) {
    const { data } = await api.get(`/api/groups/${groupId}/activity-setup`);
    return data;
}

/** GET /api/groups/{id}/activity-templates/{templateId} → { id, title, setup } */
export async function getActivityTemplate(groupId, templateId) {
    const { data } = await api.get(`/api/groups/${groupId}/activity-templates/${templateId}`);
    return data;
}

/** DELETE /api/groups/{id}/activity-templates/{templateId} → 204 */
export async function deleteActivityTemplate(groupId, templateId) {
    await api.delete(`/api/groups/${groupId}/activity-templates/${templateId}`);
}

/** POST /api/groups/{id}/activity-materials (multipart: file) → { id, name, slides }. 422 errors.file. */
export async function uploadActivityMaterial(groupId, file) {
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post(`/api/groups/${groupId}/activity-materials`, body);
    return data;
}

/** POST /api/groups/{id}/activities → { id, state }. 422 with the field errors. */
export async function createActivity(groupId, activity) {
    const { data } = await api.post(`/api/groups/${groupId}/activities`, toPayload(activity));
    return data;
}

/** PUT /api/groups/{id}/activities/{activityId} → { id, state }. 409 once it has opened. */
export async function updateActivity(groupId, activityId, activity) {
    const { data } = await api.put(`/api/groups/${groupId}/activities/${activityId}`, toPayload(activity));
    return data;
}

/**
 * GET /api/groups/{id}/activities/{activityId} → the whole setup, the totals, and per Unit:
 * { id, name, results_published_at, expected, submitted, finalized, average,
 *   members: [{ id, name, submission: { id, attempt, status, ai_score, final_score, submitted_at } | null }] }
 */
export async function getActivity(groupId, activityId) {
    const { data } = await api.get(`/api/groups/${groupId}/activities/${activityId}`);
    return data;
}

/** POST …/close → 204. Locks an open activity now. */
export async function closeActivity(groupId, activityId) {
    await api.post(`/api/groups/${groupId}/activities/${activityId}/close`);
}

/** POST …/cancel → 204. Stops a scheduled or open activity for every Unit. */
export async function cancelActivity(groupId, activityId) {
    await api.post(`/api/groups/${groupId}/activities/${activityId}/cancel`);
}

/** POST …/units/{unitId}/publish → 204. Publishes one Unit's results once the activity locks. */
export async function publishUnitResults(groupId, activityId, unitId) {
    await api.post(`/api/groups/${groupId}/activities/${activityId}/units/${unitId}/publish`);
}

/** POST …/approve { note? } → { id, state }. A Host approves a Coach's activity. */
export async function approveActivity(groupId, activityId, note = null) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/approve`, { note });
    return data;
}

/** POST …/request-changes { note } → { id, state }. Sends a Coach's activity back. 422 errors.note. */
export async function requestActivityChanges(groupId, activityId, note) {
    const { data } = await api.post(`/api/groups/${groupId}/activities/${activityId}/request-changes`, { note });
    return data;
}

// ---- Wizard state ⇄ API --------------------------------------------------------

/** The wizard's state (createInitialActivity() shape) → the request body. */
export function toPayload(activity) {
    const { delivery, content, schedule } = activity;
    const guided = delivery.method === 'guided';
    const hostMaterial = guided && content.provider === 'host';

    return {
        title: activity.title.trim(),
        instructions: activity.instructions.trim() || null,
        time_limit_minutes: activity.timeLimit,
        unit_ids: activity.unitIds,
        criteria: { pillars: activity.pillars, custom: activity.custom },
        delivery_method: delivery.method,
        delivery_goal: guided ? delivery.goal : null,
        material_provider: guided ? content.provider : null,
        material_id: hostMaterial ? (content.file?.id ?? null) : null,
        sections: hostMaterial
            ? content.sections.map(({ title, from, to, minutes }) => ({ title, from, to, minutes }))
            : null,
        topic: guided ? null : content.topic.trim() || null,
        questions: guided ? null : content.questions.map((question) => question.text),
        release: schedule.release,
        opens_at: schedule.release === 'scheduled' ? toIso(schedule.releaseDate, schedule.releaseTime) : null,
        due_at: toIso(schedule.dueDate, schedule.dueTime),
        attempts: schedule.attempts,
        notify: activity.notify,
        save_as_template: activity.saveAsTemplate,
    };
}

/** A saved activity (getActivity()) → the wizard's state, to edit it. */
export function fromActivity(saved) {
    const opens = fromIso(saved.opens_at);
    const due = fromIso(saved.due_at);

    return {
        ...fromSetup(saved),
        unitIds: saved.units.map((unit) => unit.id),
        content: {
            provider: saved.material_provider ?? 'host',
            file: saved.material,
            sections: saved.sections.map((section, index) => ({ id: index + 1, ...section })),
            topic: saved.topic ?? '',
            questions: toQuestionItems(saved.questions),
        },
        schedule: {
            release: 'scheduled',
            releaseDate: opens.date,
            releaseTime: opens.time,
            dueDate: due.date,
            dueTime: due.time,
            attempts: saved.attempts,
        },
    };
}

/** A template's setup (or a saved activity) → the wizard's state, with fresh Units and dates. */
export function fromSetup(setup) {
    const fresh = createInitialActivity();

    return {
        ...fresh,
        title: setup.title ?? '',
        instructions: setup.instructions ?? '',
        timeLimit: setup.time_limit_minutes ?? fresh.timeLimit,
        // The server keeps each pillar's id, name, weight and factors; its one-letter label comes from the defaults.
        pillars: setup.criteria?.pillars
            ? setup.criteria.pillars.map((pillar) => ({
                  ...pillar,
                  short: DEFAULT_PILLARS.find((item) => item.id === pillar.id)?.short ?? pillar.name[0],
              }))
            : fresh.pillars,
        custom: setup.criteria?.custom ?? fresh.custom,
        delivery: { method: setup.delivery_method ?? 'guided', goal: setup.delivery_goal ?? 'visual' },
        content: {
            ...fresh.content,
            provider: setup.material_provider ?? 'host',
            // A template keeps the sections but not the file: upload the deck again.
            topic: setup.topic ?? '',
            questions: toQuestionItems(setup.questions ?? []),
        },
        schedule: { ...fresh.schedule, attempts: setup.attempts ?? fresh.schedule.attempts },
        notify: setup.notify ?? fresh.notify,
    };
}

/** The API keeps questions as plain text; the wizard lists them as { id, text }. */
function toQuestionItems(questions) {
    return questions.map((text, index) => ({ id: index + 1, text }));
}
