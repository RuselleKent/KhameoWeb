// FRONTEND ONLY: no backend yet. The one request the Analytics page makes (docs/api-analytics.md).
// While USE_MOCK is true, getAnalytics answers from the sample sessions in src/mockdata/analytics.js,
// worked out the way the contract describes, so the range and source filters really filter.
// BACKEND: set USE_MOCK to false once GET /api/analytics exists. The page doesn't change.

import api from '../../lib/api';
import { MOCK_SESSIONS, MOCK_SOURCES, PILLAR_TIPS } from '../../mockdata/analytics';

// ---- Mock switches -------------------------------------------------------------
export const USE_MOCK = true;

// What the mock answers with, to check each state of the page:
// 'data' (sample sessions), 'new_user' (no sessions at all) or 'error' (the request fails).
const MOCK_STATE = 'data';

const MOCK_DELAY_MS = 400;

// ---- Request -------------------------------------------------------------------

/**
 * GET /api/analytics?range=&source= → the whole dashboard, shape in docs/api-analytics.md:
 * { range, source, has_sessions, sources, stats, scores, pillars, focus_next, fillers, pace,
 *   most_improved, weekly_minutes, personal_bests, last_session }
 * range: '7d' | '30d' | 'all'. source: 'all', 'solo', 'live' or a group id.
 */
export async function getAnalytics({ range = '30d', source = 'all' } = {}) {
    if (USE_MOCK) return mockAnalytics(range, source);
    const { data } = await api.get('/api/analytics', { params: { range, source } });
    return data;
}

// ---- Mock helpers --------------------------------------------------------------
// FRONTEND ONLY: the backend works all of this out itself.

const DAY_MS = 24 * 60 * 60 * 1000;
const RANGE_DAYS = { '7d': 7, '30d': 30, all: null };
const PILLARS = ['Content', 'Delivery', 'Structure', 'Engagement'];

function mockAnalytics(range, source) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (MOCK_STATE === 'error') {
                reject(new Error('Mock: GET /api/analytics failed.'));
                return;
            }
            const sessions = MOCK_STATE === 'new_user' ? [] : MOCK_SESSIONS;
            resolve(structuredClone(buildAnalytics(sessions, range, source)));
        }, MOCK_DELAY_MS);
    });
}

const scoreOf = (session) => session.attempts[session.attempts.length - 1];
const timeOf = (session) => new Date(session.started_at).getTime();
const sum = (numbers) => numbers.reduce((total, value) => total + value, 0);
const averageOf = (numbers) => (numbers.length ? sum(numbers) / numbers.length : null);
const whole = (number) => (number == null ? null : Math.round(number));
const oneDecimal = (number) => (number == null ? null : Math.round(number * 10) / 10);

/** Builds the GET /api/analytics body from every session the user has. */
function buildAnalytics(all, range, source) {
    const now = Date.now();
    const days = range in RANGE_DAYS ? RANGE_DAYS[range] : 30;
    const from = days == null ? null : now - days * DAY_MS;

    const ofSource = (list) => (source === 'all' ? list : list.filter((session) => session.source_id === source));
    const between = (list, start, end) => list.filter((session) => timeOf(session) >= start && timeOf(session) < end);

    const everySession = [...all].sort((a, b) => timeOf(a) - timeOf(b));
    const inRange = from == null ? everySession : everySession.filter((session) => timeOf(session) >= from);
    const sessions = ofSource(inRange);
    const hasAny = sessions.length > 0;

    const sources = MOCK_SOURCES.map((item) => {
        const own = inRange.filter((session) => session.source_id === item.id);
        return {
            ...item,
            count: own.length,
            attempts: sum(own.map((session) => session.attempts.length)),
            average: whole(averageOf(own.map(scoreOf))),
        };
    });

    const pillars = hasAny ? pillarsOf(sessions, ofSource(everySession), now) : [];
    const lowest = pillars.reduce((low, pillar) => (!low || pillar.score < low.score ? pillar : low), null);

    // The period just before the range, for "down from 6.1".
    const before = days == null ? [] : between(ofSource(everySession), from - days * DAY_MS, from);

    return {
        range,
        source,
        has_sessions: all.length > 0,
        sources,
        stats: {
            sessions: sessions.length,
            average_score: whole(averageOf(sessions.map(scoreOf))),
            improvement: improvementOf(sessions),
            best: bestOf(sessions),
            speaking_seconds: sum(sessions.map((session) => session.speaking_seconds)),
            attempts: sum(sessions.map((session) => session.attempts.length)),
            streak_days: streakOf(everySession, now),
        },
        scores: sessions.map((session) => ({
            session_id: session.session_id,
            title: session.title,
            kind: session.kind,
            label: session.label,
            started_at: session.started_at,
            score: scoreOf(session),
        })),
        pillars,
        focus_next: lowest ? { pillar: lowest.name, score: lowest.score, tip: PILLAR_TIPS[lowest.name] } : null,
        fillers: hasAny
            ? {
                  per_minute: oneDecimal(averageOf(sessions.map((session) => session.fillers_per_minute))),
                  previous_per_minute: oneDecimal(averageOf(before.map((session) => session.fillers_per_minute))),
                  words: topFillers(sessions),
              }
            : null,
        pace: hasAny
            ? {
                  wpm: whole(averageOf(sessions.map((session) => session.wpm))),
                  target_min: 130,
                  target_max: 160,
                  long_pauses_per_session: whole(averageOf(sessions.map((session) => session.long_pauses))),
              }
            : null,
        most_improved: mostImprovedOf(sessions),
        weekly_minutes: weeklyMinutesOf(ofSource(everySession), now),
        personal_bests: personalBestsOf(everySession),
        last_session: hasAny ? null : lastSessionOf(ofSource(everySession)),
    };
}

/** Average of each pillar, and its change from the week before last week to last week. */
function pillarsOf(sessions, sourceSessions, now) {
    const lastWeek = sourceSessions.filter((session) => timeOf(session) >= now - 7 * DAY_MS);
    const weekBefore = sourceSessions.filter(
        (session) => timeOf(session) >= now - 14 * DAY_MS && timeOf(session) < now - 7 * DAY_MS,
    );
    const pillarAverage = (list, name) => averageOf(list.map((session) => session.pillars[name]));

    return PILLARS.map((name) => {
        const recent = pillarAverage(lastWeek, name);
        const earlier = pillarAverage(weekBefore, name);
        return {
            name,
            score: whole(pillarAverage(sessions, name)),
            change: recent == null || earlier == null ? null : whole(recent) - whole(earlier),
        };
    });
}

/** Newest score minus the first score of the same source in the range. */
function improvementOf(sessions) {
    const newest = sessions[sessions.length - 1];
    if (!newest) return null;
    const first = sessions.find((session) => session.source_id === newest.source_id);
    if (first === newest) return null;
    return {
        change: scoreOf(newest) - scoreOf(first),
        kind: newest.kind,
        label: newest.label,
        from: first.started_at,
        to: newest.started_at,
    };
}

/** Highest score; the newest wins a tie. */
function bestOf(sessions) {
    const best = sessions.reduce((top, session) => (!top || scoreOf(session) >= scoreOf(top) ? session : top), null);
    if (!best) return null;
    return {
        session_id: best.session_id,
        title: best.title,
        kind: best.kind,
        score: scoreOf(best),
        started_at: best.started_at,
    };
}

function topFillers(sessions) {
    const words = Object.keys(sessions[0].fillers);
    return words
        .map((word) => ({ word, count: sum(sessions.map((session) => session.fillers[word])) }))
        .filter((item) => item.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 4);
}

/** The session with the biggest gain from its first attempt to its latest. */
function mostImprovedOf(sessions) {
    let top = null;
    sessions.forEach((session) => {
        const gain = scoreOf(session) - session.attempts[0];
        if (gain > 0 && (!top || gain >= top.gain)) top = { session, gain };
    });
    if (!top) return null;
    const { session } = top;
    return {
        session_id: session.session_id,
        title: session.title,
        kind: session.kind,
        logo_url: session.logo_url,
        attempts: session.attempts,
    };
}

/** Minutes spoken in each of the last 7 weeks (Monday to Sunday), this week last. */
function weeklyMinutesOf(sessions, now) {
    const thisMonday = startOfDay(new Date(now));
    thisMonday.setDate(thisMonday.getDate() - ((thisMonday.getDay() + 6) % 7));

    return Array.from({ length: 7 }, (_, index) => {
        const start = new Date(thisMonday);
        start.setDate(start.getDate() - (6 - index) * 7);
        const end = new Date(start);
        end.setDate(end.getDate() + 7);
        const seconds = sum(
            sessions
                .filter((session) => timeOf(session) >= start.getTime() && timeOf(session) < end.getTime())
                .map((session) => session.speaking_seconds),
        );
        return { week_start: dayKey(start), minutes: Math.round(seconds / 60) };
    });
}

/** All-time bests over every session and source. */
function personalBestsOf(sessions) {
    const top = (list, value) => list.reduce((best, item) => (!best || value(item) >= value(best) ? item : best), null);
    const highest = top(sessions, scoreOf);
    const longest = top(sessions, (session) => session.speaking_seconds);
    const bestLive = top(
        sessions.filter((session) => session.kind === 'live'),
        scoreOf,
    );

    return {
        highest_score: highest ? { score: scoreOf(highest), title: highest.title } : null,
        longest_session: longest ? { seconds: longest.speaking_seconds, title: longest.title } : null,
        best_live_part: bestLive
            ? { score: scoreOf(bestLive), part: bestLive.part, started_at: bestLive.started_at }
            : null,
        longest_streak_days: longestStreakOf(sessions),
    };
}

function lastSessionOf(sessions) {
    const newest = sessions[sessions.length - 1];
    if (!newest) return null;
    return {
        title: newest.title,
        kind: newest.kind,
        label: newest.label,
        started_at: newest.started_at,
        score: scoreOf(newest),
    };
}

// ---- Days and streaks ----------------------------------------------------------

function startOfDay(date) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

/** "2026-10-26" in local time. */
function dayKey(date) {
    const pad = (number) => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function sessionDays(sessions) {
    return new Set(sessions.map((session) => dayKey(new Date(session.started_at))));
}

/** Days in a row up to today with a session. Today without one doesn't break it yet. */
function streakOf(sessions, now) {
    const days = sessionDays(sessions);
    const day = startOfDay(new Date(now));
    if (!days.has(dayKey(day))) day.setDate(day.getDate() - 1);
    let streak = 0;
    while (days.has(dayKey(day))) {
        streak += 1;
        day.setDate(day.getDate() - 1);
    }
    return streak;
}

function longestStreakOf(sessions) {
    const days = [...sessionDays(sessions)].sort();
    let longest = 0;
    let run = 0;
    let previous = null;
    days.forEach((key) => {
        const [year, month, date] = key.split('-').map(Number);
        const current = new Date(year, month - 1, date);
        const yesterday = previous && new Date(previous);
        yesterday?.setDate(yesterday.getDate() + 1);
        run = yesterday && dayKey(yesterday) === key ? run + 1 : 1;
        longest = Math.max(longest, run);
        previous = current;
    });
    return longest;
}
