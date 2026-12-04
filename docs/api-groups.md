# Groups API contract

Status:
- **Built in Laravel**: sections 1–2 (`Backend/app/Http/Controllers/GroupController.php`, models `Group` and
  `GroupMember`, policy `Backend/app/Policies/GroupPolicy.php`, tests in `Backend/tests/Feature/Groups`).
  The frontend calls them from `Frontend/src/features/groups/groups.api.js`.
- Every role view (private and public: Primary Host, Co-Host, Coach, Member) gets its group, its banner and
  its tabs from these endpoints. There is no frontend sample group data; sample rows come from the seeder.
- **Built in Laravel** too: join with code (section 3), Members & hosts (section 4), join requests (section 5)
  and the history table (section 6). Units are in `docs/api-units.md`, activities in `docs/api-activities.md`.
- Still mocked: create group, and the tabs not built yet (announcements, analytics, settings).
  They are built one at a time, starting with the private-group Primary Host.

Conventions (JSON, Sanctum cookies, 401 / 403 / 422 shapes) are the same as in `docs/api-auth.md`.

## Who can call these

Signed in, email verified and onboarding finished (same rules as `docs/api-home.md`).
A group can only be opened by its **active** members. Everyone else, including suspended members, gets
`404`, never `403`, so nobody can learn which private groups exist by trying ids.

## Data

**groups**: `id`, `name`, `description`, `privacy` (`private` | `public`), `kind` (`school` | `community`),
`organization` (school groups), `status` (`active` | `deactivated`).

**group_members**: one row per person per group. `role` is the person's role **in that group**
(`primary_host` | `co_host` | `coach` | `member`), `status` is `active` | `suspended`, plus `joined_at`.
A person is in a group once. Each group has exactly one `primary_host`.

URLs use the group's database `id`: `/groups/1`. Ids never change, even when a group is renamed.

## Group shape

```json
{
  "id": 1,
  "name": "ACLC Speech Center",
  "description": "The speech and debate home of ACLC College of Sta. Maria.",
  "privacy": "private",
  "kind": "school",
  "organization": "ACLC College of Sta. Maria",
  "status": "active",
  "member_count": 28,
  "my_role": "primary_host",
  "primary_host": { "id": 7, "name": "Jane Cruz" }
}
```

- `member_count` counts active people only (suspended people are left out).
- `my_role` is the signed-in user's role in this group. The app picks the tabs and pages from it together
  with `privacy` (a private-group `member` and a public-group `member` see different pages).
- `primary_host` is only in section 2.

## 1. `GET /api/groups`

Every group the user is **active** in, most recently joined first: `{ "groups": [Group, …] }`.
Home's "Groups easy access" (`GET /api/home`, `groups`) uses the same shape, limited to 4.

## 2. `GET /api/groups/{id}`

One group, for the banner and the tabs. `404` when the id isn't a number, the group doesn't exist, or the
user isn't an active member.

## 3. Join with code

Every group has its own `invite_code` (the staff link in a private group) and every Unit has its own `code`.
Codes look like `K7RM-Q4TX` and are unique across groups and Units. Links are
`{FRONTEND_URL}/groups/join?code={code}`; the app reads the code from the link.

### `GET /api/groups/lookup?code=`

Any signed-in, onboarded user. Case doesn't matter. `404` when no **active** group has that code with its link
turned on, and no **open** Unit has it.

```json
{
  "id": 2, "name": "ACLC Speech Center", "privacy": "private", "member_count": 28,
  "primary_host": "Jane Cruz",
  "unit": { "id": 1, "name": "BSIT 4-A" },
  "join_as": "member",
  "join_mode": "approval",
  "logo_url": null,
  "is_member": false,
  "has_pending_request": false
}
```

`unit` is null and `join_as` is `staff` for the group's own code.

### `POST /api/groups/join { code }`

- Already an active member → `200 { "status": "member", "group_id": 2 }`
- Otherwise a pending join request is made (or the existing one kept) → `201 { "status": "requested", "group_id": 2 }`

Private groups always need the Primary Host's approval. Throttled to 10 a minute.

## 4. Members & hosts: `GET /api/groups/{id}/staff-invite`

Primary Host only (other members `403`, outsiders `404`).

```json
{
  "invite_link": "http://localhost:5173/groups/join?code=VMMX-MMFX",
  "invite_code": "VMMX-MMFX",
  "invite_link_active": true,
  "requests": [JoinRequest],
  "units": [{ "id": 1, "name": "BSIT 4-A", "code": "ZJQK-KZWP", "status": "active" }]
}
```

`requests` holds only staff requests (made with the group's own code), oldest first.

## 5. Join requests

**JoinRequest**: `{ "id", "name", "email", "unit": { "id", "name" } | null, "sent_at" }`.
Staff requests are listed in section 4, Unit requests on the Unit's page (`docs/api-units.md` section 3).

### `POST /api/groups/{id}/join-requests/{requestId}/approve`

- Staff request: `{ "role": "co_host" | "coach", "unit_ids": [1, 3] }` (both required; `422 errors.role`,
  `errors.unit_ids`). They join with that role and look after those Units.
- Unit request: no body. They join as a Member of that Unit.

Answers `{ "member_id", "role" }`. `409` when the request was already approved or declined.

### `POST /api/groups/{id}/join-requests/{requestId}/decline`

`204`. They can ask again with the code. `409` when already handled.

## 6. History

Every change above is written to `group_events`: who (`actor_id`, null = Khameo itself), what (`action`,
`target_label`, `detail`), where in the app (`target_path`) and when. The Overview's "Recent changes" and the
History page read it (their endpoints come with those pages).

## Sample data

`php artisan db:seed --class=SampleGroupsSeeder` asks for an email and puts **that existing account** into
eight groups, one for every role view:

| Group | Privacy | Your role |
|---|---|---|
| ACLC Speech Center | private | Primary Host (3 Units, 2 staff requests, 2 Unit requests, 5 activities with submissions) |
| ACLC Debate Society | private | Co-Host |
| Bulacan Speakers Guild | private | Coach |
| ACLC Communication Arts | private | Member |
| Sta. Maria Open Mic | public | Primary Host |
| Bulacan Open Mic | public | Co-Host |
| Malolos Open Mic | public | Coach |
| Open Mic Mondays | public | Member |

Everyone else in them is a sample person with an `@sample.khameo.test` email and a random password, so nobody
can log in as them. Running it again resets the same groups (same ids, same links) instead of adding new
ones. The chosen account also becomes a verified Host (it's a Primary Host), which shows "Create group".
Set `SEED_USER_EMAIL` in `.env` to skip the question.
