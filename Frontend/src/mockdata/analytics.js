// FRONTEND ONLY: sample sessions behind the mock GET /api/analytics (docs/api-analytics.md).
// analytics.api.js works the response out of these while USE_MOCK is true, so the filters really filter.
// Fields that appear in the response use the contract's names (session_id, title, kind, label, logo_url,
// started_at, attempts, part). The rest (speaking_seconds, pillars, fillers, wpm, long_pauses) stands in for
// what the backend reads from its own tables.
// With "All time" the numbers match the Figma prototype: average 71, best 80, 1h 20m, 27 attempts,
// 5-day streak, Elevator pitch +13. Dates count back from today, so "Last 7 days" has 5 sessions
// and none from Open Mic Mondays (the "nothing in this range" screen).

const GROUP = { id: 'open-mic-mondays', label: 'Open Mic Mondays', logo_url: null };

/** Every source the user speaks in, in the order the chips show them. */
export const MOCK_SOURCES = [
    { id: 'solo', kind: 'solo', label: 'Solo practice', logo_url: null },
    { id: 'live', kind: 'live', label: 'Real Time Rehearsal', logo_url: null },
    { id: GROUP.id, kind: 'group', label: GROUP.label, logo_url: GROUP.logo_url },
];

/** One short tip per pillar, for "Focus next". */
export const PILLAR_TIPS = {
    Content: 'Back each main point with one clear example.',
    Delivery: 'Slow down and pause after each key sentence.',
    Structure: 'Say your three points out loud before you begin.',
    Engagement: 'Open with a question to the audience.',
};

// [days ago, time, kind, title, attempt scores (oldest first), speaking seconds, rehearsal part]
const ROWS = [
    [42, '19:00', 'solo', 'Self-introduction drill', [54], 120],
    [38, '20:30', 'solo', 'Introduce a classmate', [60], 150],
    [35, '19:00', 'group', 'Open Mic Monday: My hometown', [58, 62], 150],
    [27, '18:00', 'solo', 'Product demo pitch', [58, 63], 240],
    [25, '21:00', 'solo', 'Book report summary', [66], 300],
    [23, '19:30', 'solo', 'A story in two minutes', [69], 240],
    [21, '20:00', 'solo', 'Explain a process', [72], 270],
    [14, '15:00', 'live', 'Thesis defense run-through', [70], 125, 'Introduction'],
    [13, '19:00', 'group', 'Open Mic Monday: A lesson I learned', [65, 68, 71], 180],
    [11, '20:00', 'solo', 'Persuasive speech: Plant more trees', [77], 300],
    [10, '15:00', 'live', 'Thesis defense run-through', [72], 130, 'Introduction'],
    [9, '19:00', 'solo', 'Lightning talk', [74, 80], 300],
    [8, '19:00', 'group', 'Open Mic Monday: Why I speak up', [75, 79], 240],
    [4, '20:00', 'solo', 'Elevator pitch practice', [63, 70, 76], 360],
    [3, '15:00', 'live', 'Thesis defense run-through', [74], 120, 'Introduction'],
    [2, '19:30', 'solo', 'Job interview answers', [73, 78], 470],
    [1, '20:00', 'solo', 'Thesis defense', [74], 975],
    [0, '07:00', 'live', 'Thesis defense run-through', [76], 130, 'Introduction'],
];

/** The sample sessions, oldest first. */
export const MOCK_SESSIONS = ROWS.map(([days, time, kind, title, attempts, seconds, part = null], index) => {
    const score = attempts[attempts.length - 1];
    const source = MOCK_SOURCES.find((item) => item.kind === kind);

    return {
        session_id: `s-${String(index + 1).padStart(2, '0')}`,
        title,
        kind,
        source_id: source.id,
        label: source.label,
        logo_url: source.logo_url,
        part,
        started_at: daysAgo(days, time),
        attempts,
        speaking_seconds: seconds,
        // Each pillar sits near the session score; Engagement stays the weakest and dips in the last week.
        pillars: {
            Content: score + 2 + (days < 7 ? 3 : 0),
            Delivery: score + 5 - (index % 2) + (days < 7 ? 1 : 0),
            Structure: score - 3 - (index % 3 === 0 ? 1 : 0) + (days < 7 ? 1 : 0),
            Engagement: score - 8 - (days < 7 ? 2 : 0),
        },
        // Filler words drop slowly over time; speaking pace rises into the target range.
        fillers_per_minute: Math.round((6.25 - index * 0.145) * 10) / 10,
        fillers: {
            um: index % 3 !== 2 ? 1 : 0,
            like: index % 2 === 0 ? 1 : 0,
            'you know': index % 3 === 0 ? 1 : 0,
            so: index % 5 === 1 ? 1 : 0,
        },
        wpm: Math.round(124 + index * 1.4),
        long_pauses: 8 - Math.floor(index / 5),
    };
});

/** ISO time `days` before today at "HH:MM" local time, never later than an hour ago. */
function daysAgo(days, hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    const date = new Date();
    date.setDate(date.getDate() - days);
    date.setHours(hours, minutes, 0, 0);
    const latest = Date.now() - 60 * 60 * 1000;
    return new Date(Math.min(date.getTime(), latest)).toISOString();
}
