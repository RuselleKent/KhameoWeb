# Profile API contract

Status:
- **Not built in Laravel yet.** The frontend answers from sample data in
  `Frontend/src/features/profile/profile.api.js` while `USE_MOCK` is true.
- Used by the personal profile dashboard (`/profile`), opened from the profile card at the top right.
  Editing the profile stays in Settings (`/settings`, see `docs/api-onboarding.md` and `docs/api-auth.md`).

Conventions (JSON, Sanctum cookies, 401 / 403 / 422 shapes) are the same as in `docs/api-auth.md`.

## Who can call it

Signed in, email verified **and** onboarding finished (the same rules as `docs/api-home.md`).
It only returns the signed-in user's own profile. No endpoint takes a user id.

## Identity

The photo, display name, username, bio and host status are **not** repeated here: the page reads them
from the signed-in user (`GET /api/user`, "The user object" in `docs/api-auth.md`):
`avatar_url`, `display_name` (falls back to `name`), `username`, `bio`, `host_status`, `created_at`.

## 1. `GET /api/profile/badges`

Medals the user earned on **private group** Unit leaderboards (the same boards as
`GET /api/groups/{id}/leaderboard` in `docs/api-member-unit.md`).

Rules:
- A medal is earned for finishing **1st, 2nd or 3rd** on one board: one published activity, or the Unit total.
- Only boards whose results are **published** count (results publish only after every submission is graded).
- Public groups and Solo Practice don't give medals.
- A medal stays after the user leaves the group or the activity is archived (`group.name` is kept as it was).
- Newest first.

`200`

```json
{
  "totals": { "gold": 2, "silver": 1, "bronze": 1 },
  "badges": [
    {
      "id": "badge-12",
      "medal": "gold",
      "rank": 1,
      "board": { "kind": "activity", "label": "Persuasive speech" },
      "group": { "id": 4, "name": "ACLC Speech Center" },
      "unit": "BSCS 4A",
      "score": 94,
      "earned_at": "2026-11-28T09:00:00.000000Z"
    }
  ]
}
```

| Field | Notes |
|---|---|
| `totals` | How many of each medal, across every badge. All three keys are always there (0 when none). |
| `badges[].medal` | `gold` (rank 1), `silver` (rank 2) or `bronze` (rank 3). |
| `badges[].board.kind` | `activity` (one activity's board) or `unit_total` (the Unit's overall board). |
| `badges[].board.label` | The activity title, or `"Unit total"`. |
| `badges[].score` | The graded score shown on the leaderboard, 0–100. |
| `badges[].earned_at` | When that board's results were published. |

No medals yet: `200 { "totals": { "gold": 0, "silver": 0, "bronze": 0 }, "badges": [] }`.
