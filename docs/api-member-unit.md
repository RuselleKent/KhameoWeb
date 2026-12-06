# Member Unit API contract

Status: **built in Laravel**. Controller `Backend/app/Http/Controllers/Groups/MemberUnitController.php`, service
`Backend/app/Services/MemberUnitView.php`, tests in `Backend/tests/Feature/Groups/PrivateRolesTest.php`. The
frontend calls them from `Frontend/src/features/groups/memberUnit.api.js`.

Conventions are the same as `docs/api-auth.md`. These pages are for a **Member of a private group**; other roles
get `403`. A Member only ever sees their own Unit, their own scores and published results.

## 1. `GET /api/groups/{id}/my-unit`

```json
{
  "unit": { "id": 7, "name": "BSIT 4-A", "code": "BA5Z-NEUX", "members": 11, "coach": "Rina Villanueva", "co_host": "Alex Reyes", "primary_host": "Maria Santos" },
  "stats": [{ "label": "Assigned to you", "value": "0 open", "note": "Nothing waiting", "highlight": true }],
  "activities": [{
    "id": 24, "title": "Persuasive speech · Round 2", "state": "scheduled", "type": "Guided · Memorized",
    "opens_at": "...", "due_at": "...", "attempts": 2, "results_published": false,
    "my_status": "upcoming", "my_score": null, "my_submitted_at": null
  }],
  "leaderboard": [{ "name": "Jane Cruz", "score": 87, "rank": 1, "you": true }],
  "coach_feedback": { "activity": "Informative speech", "score": 89, "text": "Great hook.", "by": "Rina Villanueva" },
  "coming_up": [{ "id": 22, "date": "Dec 9", "title": "Persuasive outline", "status": "Submitted" }],
  "announcements": [{ "id": 15, "author": "Alex Reyes", "audience": "BSIT 4-A", "body": "...", "created_at": "..." }]
}
```

`my_status`: `upcoming`, `not_started`, `submitted` (being graded), `graded` (results out) or `missed`. `my_score` is only filled
once results are published.

## 2. `GET /api/groups/{id}/activities/{activityId}` (Member)

The Member's version of the activity: the card fields from section 1 plus `unit`, `instructions`,
`time_limit_minutes`, `delivery_method`, `material_provider`, `material`, `topic`, `questions`, `criteria`,
`coach` and `submission` (their submitted take: `id`, `attempt`, `status`, `submitted_at`, `ai_score`, and
`final_score`, `scores`, `feedback`, `graded_by` once published). Recording the take is Brain's
(`docs/api-brain.md`); the record button stays disabled until Brain is connected.

## 3. `GET /api/groups/{id}/leaderboard`

```json
{
  "unit": "BSIT 4-A",
  "boards": [{ "id": "activity-20", "label": "Informative speech", "rows": [{ "name": "Jane Cruz", "score": 89, "rank": 1, "you": true }] }]
}
```

One board per published activity (top 10), then `unit-total` (average of published scores). The
Member's own row is always included and marked `you`.

## 4. `GET /api/groups/{id}/my-progress`

```json
{
  "average": 87, "graded": 2, "total": 5, "rank": 1, "ranked": 11, "unit": "BSIT 4-A",
  "strongest": { "pillar": "Content", "score": 92 }, "weakest": { "pillar": "Structure", "score": 82.5 },
  "rows": [{
    "id": 19, "activity": "Self-introduction speech", "due_at": "...",
    "scores": { "content": 88, "delivery": 84, "structure": 82, "engagement": 86, "custom": 85 },
    "final": 85, "status": "published", "state": "published", "submitted": true
  }],
  "factors": [{ "name": "Introduction & Hook Execution", "score": 68 }]
}
```

`factors` are Brain's factor scores averaged over the Member's published submissions, weakest first.
