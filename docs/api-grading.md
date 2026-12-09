# Grading API contract

Status: **built in Laravel**. Controller `Backend/app/Http/Controllers/Groups/GradingController.php`, tests in
`Backend/tests/Feature/Groups/PrivateRolesTest.php`. The frontend calls them from
`Frontend/src/features/groups/grading.api.js`.

Conventions are the same as `docs/api-auth.md`. Grading is for **private groups** (public groups answer `404`)
and for anyone who can grade: the Primary Host (every Unit), Coaches (their Units) and Co-Hosts (their Units,
when the `co_host_view_submissions` rule is on). Others get `403`; a submission from a Unit the grader doesn't
look after answers `404`.

Recording a take and the AI analysis belong to Brain (`docs/api-brain.md`). This API reads the analysis Brain
saved on the submission and stores the human grade.

## 1. `GET /api/groups/{id}/review-queue`

```json
{
  "stats": [{ "label": "To review", "value": 8, "note": "Oldest from Nov 30", "highlight": true }],
  "units": [{ "id": 6, "label": "Saturday Circle", "count": 8 }],
  "queue": [{
    "id": 652, "member": "Joshua Bautista", "activity": "Impromptu circle", "unit_id": 6, "unit": "Saturday Circle",
    "submitted_at": "2026-11-30T03:49:00+00:00", "ai_score": 81, "flag": null
  }],
  "attention": [],
  "activities": [{ "id": 17, "title": "Toast practice", "due_at": "...", "state": "open", "submitted": 5, "expected": 12, "graded": 0 }]
}
```

`queue` is every ungraded submission, oldest first. `attention` lists Members with two or more missed activities.

## 2. `GET /api/groups/{id}/submissions/{submissionId}`

```json
{
  "id": 652, "group": "Bulacan Speakers Guild", "member": "Joshua Bautista", "unit": "Saturday Circle",
  "activity": { "id": 16, "title": "Impromptu circle", "type": "Practice question", "due_at": "..." },
  "attempt": 1, "attempts": 2, "submitted_at": "...", "status": "scored",
  "prompt": "What would you change about our school?", "duration_seconds": 179, "time_limit_minutes": 5,
  "telemetry": [{ "label": "Pace", "value": "152 wpm", "note": "Target 130–160", "warn": false }],
  "transcript": [{ "time": 0, "text": "Good evening, everyone." }],
  "ai_score": 81,
  "criteria": [{ "id": "content", "label": "Content", "weight": 30, "ai": 89, "yours": null, "custom": false }],
  "notes": [], "feedback": "", "final_score": null, "graded_by": null, "graded_at": null,
  "locked": false, "previous_id": null, "next_id": 661
}
```

`criteria` holds the four pillars plus the activity's custom criteria. `ai` is Brain's pillar score (custom
criteria have none). `locked` is true once that Unit's results are published. `previous_id` and `next_id` walk
the grader's queue.

## 3. `PUT /api/groups/{id}/submissions/{submissionId}/grade`

```json
{
  "scores": { "content": 88, "delivery": 80, "structure": 82, "engagement": 85, "custom-1": 90 },
  "notes": [{ "time": 42, "text": "Pause here." }],
  "feedback": "Great hook. Slow down at the turning point.",
  "submit": true
}
```

`scores` are 0–100 per criterion id; a pillar left `null` takes the AI score. A custom criterion has no AI
score, so submitting without it answers `422`. `submit: false` saves a draft;
`submit: true` sets `final_score` (the weighted average) and records who graded it. Answers the same shape as
section 2. `409` once that Unit's results are published.

Publishing a Unit's results (`docs/api-activities.md`) needs every submission graded; otherwise it answers `409`.
