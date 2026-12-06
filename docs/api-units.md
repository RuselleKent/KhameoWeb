# Units API contract

Status: **built in Laravel**. Controllers in `Backend/app/Http/Controllers/Groups` (`UnitController`,
`UnitStaffController`, `UnitMemberController`, `StaffAssignmentController`), model `Backend/app/Models/Unit.php`,
tests in `Backend/tests/Feature/Groups/UnitsTest.php`. The frontend calls them from
`Frontend/src/features/groups/units.api.js`.

Conventions are the same as `docs/api-auth.md`. Every endpoint here is for the group's **Primary Host**, except
that Co-Hosts and Coaches may also read sections 1 and 3 for the Units they look after (`GET` answers only
those Units, and `show` adds a `can` object with what they may do there). Other members get `403`, people
outside the group `404`. A Unit id from another group answers `404`.

## Data

**units**: `id`, `group_id`, `name` (unique in its group), `description`, `code` (unique, like `ZJQK-KZWP`),
`status`: `active` (open), `closed` (code stops working, members stay) or `archived` (hidden from the current
list, code stops working). Every status can be changed back.

**unit_members**: who is in each Unit, as group memberships. A Member is in their own Unit; a Co-Host or Coach
is in every Unit they look after. Their role comes from `group_members`.

## 1. `GET /api/groups/{id}/units?status=current|archived`

`current` (default) is every Unit that isn't archived, oldest first.

```json
{
  "units": [
    {
      "id": 1, "name": "BSIT 4-A", "description": "Fourth-year IT, Section A.",
      "code": "ZJQK-KZWP", "join_link": "http://localhost:5173/groups/join?code=ZJQK-KZWP",
      "status": "active", "created_at": "2026-12-04T11:00:00+00:00",
      "member_count": 9, "coaches": ["Paolo Cruz"], "co_hosts": ["Carlo Mendoza"],
      "pending_requests": 2
    }
  ],
  "archived_count": 0
}
```

## 2. `POST /api/groups/{id}/units { name, description? }`

`201` with the UnitDetail (section 3). The code is made by the server. `422 errors.name` when the name is
taken in this group.

## 3. `GET /api/groups/{id}/units/{unitId}`

**UnitDetail**:

```json
{
  "id": 1, "name": "BSIT 4-A", "description": "…", "code": "ZJQK-KZWP",
  "join_link": "http://localhost:5173/groups/join?code=ZJQK-KZWP",
  "status": "active", "created_at": "…",
  "members": [{ "id": 31, "name": "Aira Dela Cruz", "joined_at": "…" }],
  "staff": [{ "id": 4, "name": "Paolo Cruz", "role": "coach" }],
  "requests": [JoinRequest]
}
```

`members[].id` and `staff[].id` are group membership ids. `requests` are the people who asked with this Unit's
code; approve or decline them with `docs/api-groups.md` section 5.

The GET (not the PATCH or staff answers) also has:
- `members[].done` (activities submitted) and `members[].average` (of published final scores, or null)
- `activities`: this Unit's activities, newest due date first, with `id`, `title`, `state`, `type`, `opens_at`,
  `due_at`, `results_published` and this Unit's `expected`, `submitted`, `finalized`, `average`
  (`docs/api-activities.md`)
- `leaderboard`: `[{ "member_id", "name", "average", "graded", "rank" }]`, Members ranked by the average of their
  published results (latest attempt per activity). Staff are never ranked.

## 4. `PATCH /api/groups/{id}/units/{unitId} { name?, description?, status? }`

Send only what changes. Answers the UnitDetail.

## 5. Staff and members of one Unit

- `PUT /api/groups/{id}/units/{unitId}/staff { member_ids: [4, 7] }`: the full list of Co-Hosts and Coaches
  for this Unit (anyone left out is unassigned; Members stay). Answers the UnitDetail. `422` for ids that aren't
  this group's active Co-Hosts or Coaches.
- `DELETE /api/groups/{id}/units/{unitId}/members/{memberId}`: `204`. The Member leaves the Unit and the group;
  they can ask again with the code.

## 6. Staff and Unit assignments

- `GET /api/groups/{id}/staff` → `{ "units": [{ "id", "name" }], "staff": [{ "id", "name", "role", "unit_ids" }] }`
  (every active Co-Host and Coach, and the current Units).
- `PUT /api/groups/{id}/staff { assignments: [{ member_id, unit_ids }] }` sets each listed person's Units.
  Answers the same shape as the GET.

Every change in sections 2, 4, 5 and 6 is written to the group's history (`docs/api-groups.md` section 6).
