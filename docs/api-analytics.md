# Analytics API contract

Status: **not built in Laravel yet**. The frontend answers from sample data
(`Frontend/src/mockdata/analytics.js`, worked out in `Frontend/src/features/analytics/analytics.api.js`
while `USE_MOCK` is true). The page doesn't change when the real endpoint arrives.

Conventions (JSON, Sanctum cookies, 401 / 403 / 422 shapes) are the same as in `docs/api-auth.md`.
Who can call it is the same as `docs/api-home.md`: signed in, email verified, onboarding finished.

Analytics is **personal only**: it is built from the sessions in the user's Library, where they were the
speaker (Solo Practice, their own part in a Real Time Rehearsal, their group submissions). Results the user
reviews as a Coach, Co-Host or Primary Host are left out; they live in Groups.

## 1. `GET /api/analytics?range=&source=`

| Param | Values | Default |
|---|---|---|
| `range` | `7d`, `30d`, `all` | `30d` |
| `source` | `all`, `solo`, `live`, or a group id | `all` |

An unknown `range` or `source` answers `422` with `errors.range` / `errors.source`.

```json
{
  "range": "30d",
  "source": "all",
  "has_sessions": true,
  "sources": [
    { "id": "solo", "kind": "solo", "label": "Solo practice", "logo_url": null, "count": 11, "attempts": 16, "average": 70 },
    { "id": "live", "kind": "live", "label": "Real Time Rehearsal", "logo_url": null, "count": 4, "attempts": 4, "average": 73 },
    { "id": "open-mic-mondays", "kind": "group", "label": "Open Mic Mondays", "logo_url": null, "count": 3, "attempts": 7, "average": 71 }
  ],
  "stats": {
    "sessions": 18,
    "average_score": 71,
    "improvement": { "change": 6, "kind": "live", "label": "Real Time Rehearsal", "from": "2026-10-12T15:00:00+08:00", "to": "2026-10-26T15:00:00+08:00" },
    "best": { "session_id": "s-12", "title": "Lightning talk", "kind": "solo", "score": 80, "started_at": "2026-10-20T19:00:00+08:00" },
    "speaking_seconds": 4800,
    "attempts": 27,
    "streak_days": 5
  },
  "scores": [
    { "session_id": "s-01", "title": "Self-introduction drill", "kind": "solo", "label": "Solo practice", "started_at": "2026-09-14T19:00:00+08:00", "score": 54 }
  ],
  "pillars": [
    { "name": "Content", "score": 76, "change": 4 },
    { "name": "Delivery", "score": 78, "change": 2 },
    { "name": "Structure", "score": 70, "change": 1 },
    { "name": "Engagement", "score": 64, "change": -1 }
  ],
  "focus_next": { "pillar": "Engagement", "score": 64, "tip": "Open with a question to the audience." },
  "fillers": {
    "per_minute": 4.8,
    "previous_per_minute": 6.1,
    "words": [{ "word": "um", "count": 12 }, { "word": "like", "count": 9 }, { "word": "you know", "count": 6 }, { "word": "so", "count": 4 }]
  },
  "pace": { "wpm": 138, "target_min": 130, "target_max": 160, "long_pauses_per_session": 6 },
  "most_improved": { "session_id": "s-14", "title": "Elevator pitch practice", "kind": "solo", "logo_url": null, "attempts": [63, 70, 76] },
  "weekly_minutes": [
    { "week_start": "2026-09-14", "minutes": 2 },
    { "week_start": "2026-10-26", "minutes": 18 }
  ],
  "personal_bests": {
    "highest_score": { "score": 80, "title": "Lightning talk" },
    "longest_session": { "seconds": 975, "title": "Thesis defense" },
    "best_live_part": { "score": 76, "part": "Introduction", "started_at": "2026-10-26T15:00:00+08:00" },
    "longest_streak_days": 5
  },
  "last_session": null
}
```

### Which filters each part follows

| Part | `range` | `source` |
|---|---|---|
| `sources[].count`, `attempts`, `average` | yes | no (one row per source, for the chips and "Average by source") |
| `stats`, `scores`, `pillars`, `focus_next`, `fillers`, `pace`, `most_improved` | yes | yes |
| `stats.streak_days`, `personal_bests` | no | no (all-time, every source) |
| `weekly_minutes` | no (always the last 7 weeks) | yes |
| `last_session` | no | yes |

### How each value is worked out

A session's **score** is the score of its latest attempt. Scores are whole numbers 0–100. Days and weeks use
`KHAMEO_TIMEZONE` (default `Asia/Manila`); weeks start on Monday. `7d` and `30d` count back from now.

- `has_sessions`: the user has at least one session at all, ignoring both filters. `false` shows the
  "Your analytics start with your first session" screen; the rest of the body can be empty then.
- `sources`: Solo, Live, then every group the user is a **Member** of (as a speaker), even with `count: 0`.
  `average` is `null` when `count` is 0. `attempts` is every attempt of those sessions.
- `stats.sessions`: sessions matching both filters. `0` with `has_sessions: true` shows the
  "No … sessions in the last 7 days" screen.
- `stats.improvement`: take the newest session; find the first session **of the same source** in the range;
  `change` is newest score minus that score. `null` when that source has only one session in the range.
- `stats.best`: highest score in the range (newest wins a tie). `null` with no sessions.
- `stats.speaking_seconds`: speaking time of every attempt (in a rehearsal, only the user's own part).
- `stats.streak_days`: days in a row, up to today, with at least one session. Today without a session
  doesn't break it until the day ends.
- `scores`: every session in the filters, **oldest first**. Each point on the chart opens `/library/{session_id}`.
- `pillars`: average of each pillar over the filtered sessions, always in this order. `change` is the average
  of the last 7 days minus the 7 days before, for the chosen source (`null` when either week has no session).
  `[]` with no sessions.
- `focus_next`: the lowest pillar, with one short tip for it. `null` with no sessions.
- `fillers.per_minute`: filler words per minute of speaking, one decimal. `previous_per_minute` is the same
  for the period just before the range (`null` for `all`, or when there was no session then).
  `words`: the 4 most used, most first, without zeros. `fillers` is `null` with no sessions.
- `pace.wpm`: average words per minute. `target_min` / `target_max` is the comfortable range (130–160 for now).
  `long_pauses_per_session` rounds to a whole number. `pace` is `null` with no sessions.
- `most_improved`: the session with the biggest gain from its first to its latest attempt (`attempts` holds every
  attempt's score, oldest first). `null` when no session gained.
- `weekly_minutes`: 7 rows, oldest first; the last one is this week so far. `minutes` rounds to whole minutes.
- `personal_bests.best_live_part`: the user's best-scored part in a Real Time Rehearsal, `null` if none.
- `last_session`: the newest session of the chosen `source` ignoring `range`, as
  `{ "title", "kind", "label", "started_at", "score" }`. Only sent when `stats.sessions` is 0; otherwise `null`.

`kind` is always `solo`, `live` or `group`; `label` is "Solo practice", "Real Time Rehearsal" or the group's name (the page shows it as is).
