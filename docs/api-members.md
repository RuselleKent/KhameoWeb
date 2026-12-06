# Members API contract

Status: **built in Laravel**. Controller `Backend/app/Http/Controllers/Groups/MemberDirectoryController.php`,
service `Backend/app/Services/PublicMembers.php`, tests in `Backend/tests/Feature/Groups/PrivateRolesTest.php`
and `PublicGroupsTest.php`. The frontend calls them from `Frontend/src/features/groups/members.api.js`.

Conventions are the same as `docs/api-auth.md`. The private Primary Host manages people through Units and
Members & hosts (`docs/api-units.md`, `docs/api-groups.md`); section 1 is for private staff, sections 2–4 for
public groups.

## 1. `GET /api/groups/{id}/members` (private Co-Host and Coach)

Their Units, each with its Members and waiting join requests.

```json
{
  "can_approve": true,
  "units": [{
    "id": 4, "name": "Varsity A", "code": "MHM2-RN9D",
    "members": [{ "id": 31, "name": "Liza Gomez", "joined_at": "...", "done": 3, "total": 4, "average": 84 }],
    "requests": [{ "id": 7, "name": "Mark Diaz", "email": "mark@example.com", "unit": { "id": 4, "name": "Varsity A" }, "message": null, "sent_at": "..." }]
  }]
}
```

`can_approve` is true for a Co-Host when the `co_host_approve_requests` rule is on. Requests are approved and
declined with `docs/api-groups.md` section 6.

## 2. `GET /api/groups/{id}/members` (public groups)

Query: `role` (`all`, `primary_host`, `co_host`, `coach`, `member`), `search`, `status` (`all`, `Active`,
`Waitlisted`, `Inactive`, `Suspended`), `joined` (`any` or `YYYY-MM`), `activity` (`any`, `slot`, `none`), `sort` (`active`, `name`,
`newest`), `page`, `per_page` (10, 25, 50).

```json
{
  "view": "list", "can_manage": true,
  "counts": { "all": 21, "primary_host": 1, "co_host": 1, "coach": 1, "member": 18 },
  "join_requests": 4, "months": ["2026-10"],
  "rows": [{
    "id": 1805, "name": "Aira Dela Cruz", "email": "aira@example.com", "you": false, "role": "member",
    "status": "Active", "joined_at": "...", "activities": "2 of 4", "slot": "Lightning Talks · #1",
    "last_active_at": "..."
  }],
  "total": 21, "page": 1, "per_page": 10
}
```

`email` and `join_requests` are only sent to the Primary Host. A Co-Host sees everyone; a Coach sees who holds a
slot in the activities they wrote. Active means they did something in the last 30 days.

## 3. `GET /api/groups/{id}/members/{memberId}` (public Primary Host and Co-Host)

A row from section 2 plus `bio`, `joined_through`, `current_slots`, `waitlists`, `stats`, `history` (one line
per activity: `activity_id`, `activity`, `due_at`, `slot`, `waiting`, `status`, `reactions`, `feedback`) and
`can_manage`.

## 4. Actions (public Primary Host)

- `PATCH /api/groups/{id}/members/{memberId} { role }`: `co_host`, `coach` or `member`.
- `POST /api/groups/{id}/members/{memberId}/suspend` and `/reinstate`.
- `DELETE /api/groups/{id}/members/{memberId}`: removes them from the group. Answers `204`.

The first three answer the same shape as section 3. Changing the Primary Host answers `409`. The app asks for
confirmation before suspending or removing.
