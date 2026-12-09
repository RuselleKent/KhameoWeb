# Activities API contract

Status: **built in Laravel** for every private-group role (public groups: `docs/api-public-groups.md`). Controllers in
`Backend/app/Http/Controllers/Groups` (`ActivityController`, `ActivityStatusController`, `ActivityMaterialController`,
`ActivitySetupController`), models `Activity`, `ActivityMaterial`, `ActivitySubmission`, `ActivityTemplate`, services
`ActivityService`, `ActivityProgress`, `SlideCounter`, tests in `Backend/tests/Feature/Groups/ActivitiesTest.php`.
The frontend calls them from `Frontend/src/features/groups/activities.api.js`.

Recording a take, and the AI score, come from the Brain service (`docs/api-brain.md`). It fills
`activity_submissions`; this API reads them. Until then, submissions come from the sample seeder.

Conventions are the same as `docs/api-auth.md`. People outside the group get `404`. Dates are ISO 8601 and stored
in UTC. Who sees what:

- **Primary Host**: every activity and Unit; closes, cancels, publishes results, keeps templates.
- **Co-Host**: activities for their Units; creates activities (published right away) when allowed; approves their
  Coaches' activities. Can't close, cancel or publish.
- **Coach**: activities for the Units they coach; creates activities that wait for approval (`state: pending`).
- **Member**: `GET` only, with their own status (`docs/api-member-unit.md`).

## States

Worked out from the dates every time, so they never go stale:

| State | When |
|---|---|
| `draft` | a Coach's activity sent back with a note (`approval: changes_requested`) |
| `pending` | a Coach's activity waiting for a Host (`approval: pending`) |
| `scheduled` | before `opens_at` (it can be edited until it opens) |
| `open` | from `opens_at` until `due_at` |
| `locked` | after `due_at`, until every Unit's results are published |
| `published` | every Unit's results are published |
| `cancelled` | the host cancelled it |

## Progress numbers

Per Unit and in total: `expected` (active Members of its Units), `submitted` (Members with a submission; their
latest attempt counts), `finalized` (of those, with a final score) and `average` (of final scores, or null).

## 1. `GET /api/groups/{id}/activities`

```json
{
  "units": [{ "id": 1, "name": "BSIT 4-A", "code": "ZJQK-KZWP", "status": "active", "member_count": 9,
              "coaches": ["Paolo Cruz"], "open_activities": 2, "completion": 64 }],
  "activities": [{ "id": 3, "title": "Persuasive outline", "state": "open", "type": "Guided · Memorized",
                   "delivery_method": "guided", "opens_at": "…", "due_at": "…",
                   "units": [{ "id": 1, "name": "BSIT 4-A", "results_published": false }],
                   "expected": 22, "submitted": 9, "finalized": 0, "average": null }]
}
```

`completion` is submitted ÷ expected over the Unit's activities that have opened (not cancelled), or null.

## 2. `GET /api/groups/{id}/activity-setup`

What the wizard needs: `{ "group": { "id", "name" }, "units": [{ "id", "name", "member_count", "coaches", "co_hosts" }],
"templates": [{ "id", "title", "created_at" }] }`. Only open Units can get activities.

## 3. `POST /api/groups/{id}/activity-materials` (multipart: `file`)

A `.pptx` or `.pdf` up to 50 MB → `201 { "id", "name", "slides" }`. `slides` is counted from the file (null when it
can't be read). Files are stored privately. `422 errors.file`.

## 4. Create and edit

- `POST /api/groups/{id}/activities` → `201 { "id", "state" }`
- `PUT /api/groups/{id}/activities/{activityId}` → `{ "id", "state" }`; `409` once it has opened.

Body (the whole wizard):

```json
{
  "title": "Persuasive speech", "instructions": "…", "time_limit_minutes": 5,
  "unit_ids": [1, 2],
  "criteria": { "pillars": [{ "id": "content", "name": "Content", "weight": 30,
                              "factors": [{ "id": "topic", "name": "…", "description": "…", "weight": 20, "on": true }] }],
                "custom": [{ "id": "visual-aids", "name": "Use of visual aids", "description": "…", "weight": 10 }] },
  "delivery_method": "guided", "delivery_goal": "visual",
  "material_provider": "host", "material_id": 4,
  "sections": [{ "title": "Introduction", "from": 1, "to": 3, "minutes": 2 }],
  "topic": null, "questions": null,
  "release": "scheduled", "opens_at": "…", "due_at": "…",
  "attempts": 2, "notify": ["1 hour before"], "save_as_template": true
}
```

Rules: `time_limit_minutes` is 5, 10, 15, 20, 30, 45 or 60; Units must be this group's open Units; the four pillars
(`content`, `delivery`, `structure`, `engagement`) plus custom criteria add up to **100**, and each pillar's scored
factors add up to **100** (`422 errors.criteria`); a Guided activity needs `delivery_goal` and `material_provider`, and
`material_id` when the host provides it; a Practice question round needs `questions`; `release: "now"` opens it
right away, `"scheduled"` needs a future `opens_at`; `due_at` is after both; `attempts` is 1–3.
`save_as_template` also saves the setup (without Units and dates) as a template.

## 5. `GET /api/groups/{id}/activities/{activityId}`

The whole setup (same fields as the body, plus `material: { id, name, slides }`, `state`, `type`, `editable`,
`cancelled_at`), the totals, and per Unit:

```json
{ "id": 1, "name": "BSIT 4-A", "results_published_at": null,
  "expected": 9, "submitted": 4, "finalized": 2, "average": 81,
  "members": [{ "id": 31, "name": "Aira Dela Cruz",
                "submission": { "id": 7, "attempt": 1, "status": "scored", "ai_score": 84, "final_score": 86, "submitted_at": "…" } }] }
```

`submission` is the member's latest attempt, or null.

## 6. Host actions (each `204`)

- `POST …/activities/{activityId}/close`: locks an open activity now (`409` otherwise).
- `POST …/activities/{activityId}/cancel`: while scheduled or open (`409` otherwise).
- `POST …/activities/{activityId}/units/{unitId}/publish`: publishes one Unit's results once it's locked
  (`409` before). Its members see their final scores and the Unit leaderboard counts them.

Also: `POST …/activities/publish-ready` (Primary Host) publishes every Unit result that's locked and fully graded →
`{ "published": 2 }`. Publishing one Unit answers `409` while any of its submissions has no final score.

## 6b. Approval

- `POST …/activities/{activityId}/approve { note? }`: the Primary Host, or a Co-Host of all its Units → `{ id, state }`.
- `POST …/activities/{activityId}/request-changes { note }`: sends it back to the Coach (`note` required).
- `409` unless it's waiting for approval. The Coach edits it with `PUT` and it waits again.
- The activity answers carry `approval`, `review_note`, `reviewed_by`, `created_by`, `mine` and
  `can: { edit, manage, approve, grade }`.

## 7. Submissions

`activity_submissions`: `activity_id`, `unit_id` (null in public groups), `group_member_id`, `attempt`, `status`
(`processing`, `scored`, `failed`), `ai_score`, `analysis` (the Brain's pillar and factor scores, transcript, delivery
numbers, prompt and length), `final_score`, `scores`, `notes`, `feedback`, `graded_by`, `graded_at`,
`feedback_by`, `feedback_at`, `submitted_at`. Brain writes the take and its analysis; grading is in
`docs/api-grading.md`.

## 8. Templates

- `GET /api/groups/{id}/activity-templates/{templateId}` → `{ "id", "title", "setup" }` (`setup` has the body's fields
  without Units and dates). The wizard opens it with `/groups/{id}/activities/new?template={templateId}`.
- `DELETE /api/groups/{id}/activity-templates/{templateId}` → `204`.

Every create, edit, close, cancel and publish is written to the group's history (`docs/api-groups.md` section 6).
