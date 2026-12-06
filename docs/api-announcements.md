# Announcements API contract

Status: **built in Laravel**. Controller `Backend/app/Http/Controllers/Groups/AnnouncementController.php`, model
`Backend/app/Models/Announcement.php`, tests in `Backend/tests/Feature/Groups/PrivateRolesTest.php`. The frontend
calls them from `Frontend/src/features/groups/announcements.api.js`.

Conventions are the same as `docs/api-auth.md`. Announcements are for **private groups** only; a public group
answers `404` (it uses the Feed instead, `docs/api-public-groups.md` section 5).

## Data

**announcements**: `id`, `group_id`, `author_id`, `body` (≤1000), `pinned`, `locked`. **announcement_unit**: the
Units it goes to; none means every Unit. **announcement_reads**: who has seen it.

Who sees what:

| Role | Reads | Posts |
| --- | --- | --- |
| Primary Host | every announcement | to any Units, can pin and lock |
| Co-Host | All Units and their own Units | to their own Units, when the `co_host_post_announcements` rule is on |
| Coach | All Units and their own Units | no |
| Member | All Units and their own Unit | no |

## 1. `GET /api/groups/{id}/announcements`

Marks every listed announcement as read for the signed-in member. Pinned first, then newest first.

```json
{
  "can_post": true,
  "audiences": [{ "unit_ids": [], "label": "All Units" }, { "unit_ids": [1], "label": "BSIT 4-A" }],
  "announcements": [{
    "id": 9, "author": { "name": "Jane Cruz", "role": "Primary Host" }, "mine": true,
    "audience": "All Units", "unit_ids": [], "body": "Final speeches are recorded on Dec 14.",
    "pinned": true, "locked": false, "created_at": "2026-12-02T23:51:25+00:00",
    "seen": 18, "total": 22, "can_manage": true
  }]
}
```

`seen` and `total` count the Members it is for and how many of them opened it.

## 2. `POST /api/groups/{id}/announcements { body, unit_ids, pinned? }`

`unit_ids: []` sends it to every Unit (Primary Host only). A Co-Host sending to a Unit they don't look after gets
`422` on `unit_ids`. Answers `201` with the announcement.

## 3. `PATCH /api/groups/{id}/announcements/{announcementId} { pinned?, locked? }`

A Co-Host changes only their own, unlocked announcements. Only the Primary Host locks.

## 4. `DELETE /api/groups/{id}/announcements/{announcementId}`

Same rule as section 3. Answers `204`. The app asks for confirmation first.
