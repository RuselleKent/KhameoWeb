# Home API contract

Status:
- **Built in Laravel**: sections 1–3. Controller `Backend/app/Http/Controllers/HomeController.php`,
  model `Backend/app/Models/PracticeSession.php` (+ `Models/Collections/PracticeSessionCollection.php` for the
  score maths), tests in `Backend/tests/Feature/Home`. The frontend calls them from
  `Frontend/src/features/home/home.api.js`.
- Data comes from the new `practice_sessions` table (one row per recorded Solo Practice session).
- Parts that belong to modules not built yet are **empty on purpose**, so Home shows its empty states
  instead of sample data: `next_up` (Real Time Rehearsal), `stats.due_this_week`
  (group activities) and the upcoming list (section 2).

Conventions (JSON, Sanctum cookies, 401 / 403 / 422 shapes) are the same as in `docs/api-auth.md`.

## Who can call these

Signed in, email verified **and** onboarding finished:

| Situation | Answer |
|---|---|
| Not signed in | `401` |
| Email not verified | `403 { "message": "Verify your email first.", "code": "email_unverified" }` |
| Onboarding not finished | `403 { "message": "Finish setting up your account first.", "code": "not_onboarded" }` |

Every number is worked out from the signed-in user's own rows. No endpoint takes a user id.

## Endpoints at a glance

| # | Method & path | Used by |
|---|---|---|
| 1 | `GET /api/home` | Home: Next up, stat tiles, Groups easy access, health score, four pillars |
| 2 | `GET /api/home/upcoming?limit=` | Home: Upcoming calendar and the activities list |
| 3 | `GET /api/home/events?from=&to=` | Home: Week and Month views |

## 1. `GET /api/home`

```json
{
  "next_up": null,
  "stats": {
    "due_this_week": 0,
    "streak_days": 3,
    "best_streak": "5 days",
    "average_score": 76,
    "average_change": 4,
    "minutes_this_week": 52
  },
  "groups": [],
  "health": { "score": 76, "change": 6, "since": "2026-11-20T11:00:00+00:00", "weakest_pillar": "Engagement" },
  "pillars": [
    { "name": "Content", "score": 76, "change": 4 },
    { "name": "Delivery", "score": 78, "change": 2 },
    { "name": "Structure", "score": 70, "change": 1 },
    { "name": "Engagement", "score": 64, "change": -1 }
  ]
}
```

How each value is worked out. Days and weeks use `KHAMEO_TIMEZONE` (default `Asia/Manila`); weeks start on Monday.

| Field | Meaning | When there's no data |
|---|---|---|
| `next_up` | Next live rehearsal. **Empty until Real Time Rehearsal has a backend.** | `null` |
| `stats.due_this_week` | Group activities due this week. **0 until group activities have a backend.** | `0` |
| `stats.streak_days` | Days in a row with at least one recorded session, up to today (or yesterday if nothing yet today) | `0` |
| `stats.best_streak` | Longest such run, as text: `"5 days"` | `"0 days"` |
| `stats.average_score` | Average overall score of scored sessions in the last 30 days | `null` |
| `stats.average_change` | Average of the last 7 days minus the 7 days before | `null` if either week has no scores |
| `stats.minutes_this_week` | Minutes recorded since Monday | `0` |
| `groups` | Groups easy access: the 4 groups joined most recently, in the Group shape of `docs/api-groups.md` | `[]` |
| `health.score` | Average overall score of the last 5 scored sessions | whole `health` is `null` |
| `health.change` | That minus the average of the 5 sessions before them (0 if there are none) | |
| `health.since` | When the oldest of those 5 sessions was recorded | |
| `health.weakest_pillar` | The pillar with the lowest score below | |
| `pillars[]` | Content, Delivery, Structure, Engagement: average of the last 5 scored sessions, `change` vs the 5 before | `[]` |

Sessions still being scored (`processing`) or `failed` count for minutes and streaks, not for scores.

## 2. `GET /api/home/upcoming?limit=`

`limit` is optional, 1–50 (default 20). Answers `{ "events": [] }` for now: upcoming items come from live
rehearsals, group activities and scheduled practice, none of which have a backend yet. The app shows
"Nothing coming up". Event shape: see section 3.

## 3. `GET /api/home/events?from=&to=`

`from` and `to` are ISO dates, `to` after `from`, at most 62 days apart (`422` with `errors.to` otherwise).
Returns the user's practice sessions recorded in `[from, to)`, oldest first, as past events:

```json
{
  "events": [
    {
      "id": "practice-12",
      "title": "Thesis defense run-through",
      "kind": "past",
      "detail": "Solo practice",
      "starts_at": "2026-12-01T12:15:00+00:00",
      "where": "Solo",
      "status": "done",
      "score": 77,
      "url": "/practice"
    }
  ]
}
```

`score` is `null` while a session is still being scored.

## Sample data

`php artisan db:seed --class=SamplePracticeSessionsSeeder` asks for an email and gives **that one
existing account** three weeks of sample sessions (it replaces that account's sessions and never creates
accounts). Set `SEED_USER_EMAIL` in `.env` to skip the question. Other accounts keep an empty Home.