// FRONTEND ONLY: no backend yet. Requests for the personal profile dashboard (/profile), docs/api-profile.md.
// The photo, names and bio come from the signed-in user (useAuth); only the medals are loaded here.
// While USE_MOCK is true, getMyBadges() answers from the sample data at the bottom.
// BACKEND: set USE_MOCK to false once Laravel has GET /api/profile/badges. The page doesn't change.

import api from '../../lib/api';

// ---- Mock switch ---------------------------------------------------------------
export const USE_MOCK = true;

const MOCK_DELAY_MS = 400;

/**
 * GET /api/profile/badges →
 * { totals: { gold, silver, bronze },
 *   badges: [{ id, medal: 'gold' | 'silver' | 'bronze', rank, board: { kind: 'activity' | 'unit_total', label },
 *              group: { id, name }, unit, score, earned_at }] }   (newest first)
 * Medals from top-3 finishes on private group Unit leaderboards.
 */
export async function getMyBadges() {
    if (USE_MOCK) return mock(SAMPLE_BADGES);
    const { data } = await api.get('/api/profile/badges');
    return data;
}

function mock(value) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), MOCK_DELAY_MS));
}

// ---------------------------------------------------------------------------
// FRONTEND ONLY: sample data in the contract's shape. Replace with the backend later.
// For the empty state, set SAMPLE_BADGES to { totals: { gold: 0, silver: 0, bronze: 0 }, badges: [] }.
// ---------------------------------------------------------------------------

const SAMPLE_BADGES = {
    totals: { gold: 2, silver: 2, bronze: 1 },
    badges: [
        {
            id: 'badge-5',
            medal: 'gold',
            rank: 1,
            board: { kind: 'activity', label: 'Persuasive speech' },
            group: { id: 4, name: 'ACLC Speech Center' },
            unit: 'BSCS 4A',
            score: 94,
            earned_at: '2026-11-28T09:00:00.000000Z',
        },
        {
            id: 'badge-4',
            medal: 'silver',
            rank: 2,
            board: { kind: 'unit_total', label: 'Unit total' },
            group: { id: 4, name: 'ACLC Speech Center' },
            unit: 'BSCS 4A',
            score: 89,
            earned_at: '2026-11-21T09:00:00.000000Z',
        },
        {
            id: 'badge-3',
            medal: 'gold',
            rank: 1,
            board: { kind: 'activity', label: 'Impromptu: one-minute pitch' },
            group: { id: 7, name: 'ACLC Debate Society' },
            unit: 'Novice debaters',
            score: 91,
            earned_at: '2026-11-14T09:00:00.000000Z',
        },
        {
            id: 'badge-2',
            medal: 'bronze',
            rank: 3,
            board: { kind: 'activity', label: 'Informative talk' },
            group: { id: 4, name: 'ACLC Speech Center' },
            unit: 'BSCS 4A',
            score: 85,
            earned_at: '2026-11-07T09:00:00.000000Z',
        },
        {
            id: 'badge-1',
            medal: 'silver',
            rank: 2,
            board: { kind: 'activity', label: 'Self-introduction' },
            group: { id: 7, name: 'ACLC Debate Society' },
            unit: 'Novice debaters',
            score: 88,
            earned_at: '2026-10-30T09:00:00.000000Z',
        },
    ],
};
