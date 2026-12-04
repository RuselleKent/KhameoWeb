// Every request the Home page makes, in one place. Built in Laravel: docs/api-home.md.
// Sample data comes from the seeders (SamplePracticeSessionsSeeder, SampleGroupsSeeder), not from here.

import api from '../../lib/api';
import { ROLE_LABELS, privacyLabel } from '../groups/groups.api';

// ---- Dashboard -----------------------------------------------------------------

/**
 * GET /api/home →
 * {
 *   next_up: { title, starts_at, lobby_code, is_host, parts_assigned, parts_total } | null,
 *   stats: { due_this_week, streak_days, best_streak, average_score, average_change, minutes_this_week },
 *   groups: [Group],   (docs/api-groups.md)
 *   health: { score, change, since, weakest_pillar },
 *   pillars: [{ name, score, change }],
 * }
 * Scores are 0–100. `change` is the difference since `since` (or last week for the average).
 * Resolves with `groups` as cards: [{ id, name, privacy, role, member_count }].
 */
export async function getHome() {
    const { data } = await api.get('/api/home');
    return {
        ...data,
        groups: data.groups.map((group) => ({
            id: group.id,
            name: group.name,
            privacy: privacyLabel(group.privacy),
            role: ROLE_LABELS[group.my_role],
            member_count: group.member_count,
        })),
    };
}

// ---- Activities and events -----------------------------------------------------
// Event shape: { id, title, kind, detail, starts_at, where, status, score, url }
// kind: 'live' | 'solo' | 'group' | 'past'. status: a key of EVENT_STATUS in eventStatus.js.
// `score` is only set on past sessions. `url` is where its button or row opens.

/** GET /api/home/upcoming?limit= → { events } (from now on, soonest first). */
export async function getUpcomingEvents(limit = 20) {
    const { data } = await api.get('/api/home/upcoming', { params: { limit } });
    return data;
}

/** GET /api/home/events?from=&to= (ISO dates) → { events } in that range, past sessions included. */
export async function getEvents(from, to) {
    const { data } = await api.get('/api/home/events', {
        params: { from: from.toISOString(), to: to.toISOString() },
    });
    return data;
}