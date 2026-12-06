# Overview and analytics API contract

Status: **built in Laravel**. Controllers `OverviewController` and `AnalyticsController` in
`Backend/app/Http/Controllers/Groups`, services `GroupInsights` and `PublicGroupInsights` in
`Backend/app/Services`, tests in `Backend/tests/Feature/Groups/PrivateRolesTest.php` and `PublicGroupsTest.php`.
The frontend calls them from `Frontend/src/features/groups/overview.api.js`.

Conventions are the same as `docs/api-auth.md`. Roles that a section doesn't name get `403`. Staff only ever see
numbers for the Units they look after.

## 1. `GET /api/groups/{id}/overview` (private Primary Host)

```json
{
  "stats": [{ "label": "Overall members", "value": 28 }, { "label": "Units", "value": 3 }],
  "attention": [{
    "id": "requests", "label": "Join requests", "count": "4 waiting", "tone": "warning",
    "action": "Review", "to": "members"
  }],
  "changes": [{ "id": 143, "text": "Khameo locked Solution pitch at the deadline", "at": "2026-12-02T20:38:25+00:00" }]
}
```

`attention` ids: `requests`, `evaluations`, `approvals` (Coach activities waiting), `missing`, `publish`. `to` is
the tab the button opens.

## 2. `GET /api/groups/{id}/overview` (private Co-Host)

```json
{
  "permissions": [{ "label": "Approve join requests · your Units", "allowed": true }],
  "stats": [{ "label": "Join requests", "value": 2, "note": "Joined with Unit codes", "highlight": true }],
  "attention": [{ "id": "requests", "label": "Join requests · Varsity A", "status": "2 waiting", "action": "Review", "to": "units/4" }],
  "announcements": [{ "id": 13, "author": "You", "audience": "Varsity A", "body": "...", "created_at": "..." }],
  "can_post": true
}
```

`permissions` mirrors the Co-Host rules the Primary Host set (`docs/api-group-settings.md` section 3).

## 3. `GET /api/groups/{id}/analytics` (private Primary Host, Co-Host, Coach)

```json
{
  "scope": "group",
  "stats": [{ "label": "Members", "value": "22", "note": "3 Units" }],
  "units": [{
    "id": 1, "name": "BSIT 4-A", "members": 9, "coach": "Paolo Cruz", "co_host": "Carlo Mendoza",
    "content": 75.8, "delivery": 75.9, "structure": 78.1, "engagement": 80.8, "average": 77.8, "completion": 94
  }],
  "grading": [{
    "activity_id": 4, "activity": "Practice question round", "unit_id": 1, "unit": "BSIT 4-A", "state": "Open",
    "submitted": 4, "expected": 9, "graded": 0, "result": "waiting", "published_at": null
  }],
  "factors": { "units": ["BSIT 4-A"], "rows": [{ "factor": "Vocal Variety", "overall": 74.2, "scores": [74.2] }] },
  "staff": [{ "name": "Paolo Cruz · Coach", "grades": 16, "changed_ai": 75 }]
}
```

`scope` is `group` for the Primary Host and `units` for staff. `staff` is the Primary Host's only. Pillar averages
come from graded submissions; `changed_ai` is the share of grades where the grader moved the AI score.

## 4. Public groups

### `GET /api/groups/{id}/overview` (public Primary Host and Co-Host)

```json
{
  "stats": [{ "label": "Members", "value": 21, "note": "+0 this week" }],
  "attention": [{ "id": "review-29", "label": "Impromptu Monday · from your Coach", "status": "8 slots · due Dec 14", "action": "Review and publish", "to": "activities/29/review" }],
  "permissions": [{ "label": "Manage slots and waitlist", "allowed": true, "highlight": true }],
  "team": [{ "name": "Paolo Cruz", "role": "Co-Host" }],
  "activities": [{ "id": 29, "title": "Impromptu Monday", "state": "pending", "due_at": "...", "taken": 0, "slot_count": 8 }]
}
```

`permissions` is only sent to a Co-Host.

### `GET /api/groups/{id}/analytics` (public Primary Host and Co-Host)

```json
{
  "stats": [{ "label": "Active members", "value": "11 of 21", "note": "Took a slot this month" }],
  "activities": [{ "id": 28, "activity": "Lightning Talks", "state": "open", "slots": "9 of 9", "submitted": 3, "reactions": 0, "feedback": "1 of 3" }]
}
```
