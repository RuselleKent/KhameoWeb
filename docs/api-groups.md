# Groups API contract

Status:
- **Built in Laravel**: sections 1–2 (`Backend/app/Http/Controllers/GroupController.php`, models `Group` and
  `GroupMember`, policy `Backend/app/Policies/GroupPolicy.php`, tests in `Backend/tests/Feature/Groups`).
  The frontend calls them from `Frontend/src/features/groups/groups.api.js`.
- Every role view (private and public: Primary Host, Co-Host, Coach, Member) gets its group, its banner and
  its tabs from these endpoints. There is no frontend sample group data; sample rows come from the seeder.
- **Built in Laravel** too: join with code (section 3), Members & hosts (section 4), join requests (section 5),
  the history table (section 6), who may do what (section 7), creating and leaving a group (section 8).
- The rest of a group lives in its own contracts: Units `docs/api-units.md`, activities `docs/api-activities.md`,
  History & settings `docs/api-group-settings.md`, announcements `docs/api-announcements.md`, Overview and Analytics
  `docs/api-overview.md`, grading `docs/api-grading.md`, a private-group Member's pages `docs/api-member-unit.md`,
  members lists `docs/api-members.md`, and public groups' slots, Feed and feedback `docs/api-public-groups.md`.
- Every role view (private and public) is built. Only recording a take and the AI analysis are the Brain's
  (`docs/api-brain.md`); the seeder fills sample submissions with a sample analysis.

Conventions (JSON, Sanctum cookies, 401 / 403 / 422 shapes) are the same as in `docs/api-auth.md`.

## Who can call these

Signed in, email verified and onboarding finished (same rules as `docs/api-home.md`).
A group can only be opened by its **active** members. Everyone else, including suspended members, gets
`404`, never `403`, so nobody can learn which private groups exist by trying ids.

## Data

**groups**: `id`, `name`, `tagline`, `description`, `category`, `privacy` (`private` | `public`), `kind`
(`school` | `community`), `organization` (school groups), `status` (`active` | `deactivated`), `cover_path`,
`logo_path`, `settings` (access rules), `welcome` (welcome screen), `invite_code`, `invite_link_active`,
`deletion_requested_at`.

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
  "tagline": "Year-round speaking practice for ACLC students.",
  "category": "Presentation skills",
  "cover_url": "/api/groups/1/images/cover?v=3f2a9c1b",
  "logo_url": null,
  "member_count": 28,
  "my_role": "primary_host",
  "primary_host": { "id": 7, "name": "Jane Cruz" }
}
```

Section 2 adds what the banner needs:

```json
{
  "permissions": { "manage": true, "approve_requests": true, "post_announcements": true,
                   "create_activities": true, "approve_activities": true, "grade": true },
  "transfer_for_me": { "id": 4, "from": "Jane Cruz", "sent_at": "…" } ,
  "welcome": { "enabled": true, "title": "…", "message": "…", "rules": [{ "id", "text" }], "mustAgree": true, "reagreeOnChange": true },
  "deletes_at": null
}
```

- `permissions` (section 7): public groups send `manage`, `manage_slots`, `publish_activities`, `give_feedback`.
- `transfer_for_me`: the Primary Host asked you to take over (accept or decline, `docs/api-group-settings.md` section 5).
- `welcome`: shown before the group opens until you agree (`POST /api/groups/{id}/welcome/agree`); null otherwise.
- `deletes_at`: when the group will be deleted, if the Primary Host asked.
- `launch` (public groups only, **not built yet**): `{ "required_members": 20, "joined_members": 7,
  "launched_at": null }`. `joined_members` counts active members besides the Primary Host. `launched_at` is set
  the first time it reaches `required_members` and never cleared, so the group stays in Explore if people leave.
  Until the API sends it, the app counts from `member_count`.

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

`unit` is null and `join_as` is `staff` for a private group's own code; a public group's code makes Members.
`join_mode` is `open` for a Unit code when the group turned "Unit links need approval" off.

### `POST /api/groups/join { code, message? }`

- Already an active member → `200 { "status": "member", "group_id": 2 }`
- Let in right away (a Unit whose group doesn't ask for approval) → `201 { "status": "member", "group_id": 2 }`
- Otherwise a pending join request is made (or the existing one kept) → `201 { "status": "requested", "group_id": 2 }`

`message` (optional, up to 300 characters) is shown to a public group's Primary Host. Throttled to 10 a minute.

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

**JoinRequest**: `{ "id", "name", "email", "unit": { "id", "name" } | null, "message", "sent_at" }`.
Staff requests are listed in section 4, Unit requests on the Unit's page (`docs/api-units.md` section 3), and a
public group's requests at `GET /api/groups/{id}/join-requests` (Primary Host) →
`{ "invite_link", "invite_link_active", "requests": [JoinRequest] }`.

Who decides: the Primary Host, every request. A Co-Host, Member requests for their own Units when the Primary
Host allows it (`co_host_approve_requests`). Staff requests and public-group requests stay with the Primary Host.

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
History page read it (`docs/api-overview.md`, `docs/api-group-settings.md` section 6).

## 7. Who may do what

`App\Support\GroupViewer` works out, for the signed-in person in one group, their role view (`host`, `cohost`,
`coach`, `unitMember`, `publicHost`, `publicCohost`, `publicCoach`, `member`), the Units they see (every Unit for the
Primary Host, the assigned ones for a Co-Host or Coach, their own for a Member) and what they may do:

| Ability | Who |
|---|---|
| everything | the Primary Host |
| `approve_requests`, `post_announcements`, `create_activities` | a Co-Host, when the matching `co_host_*` access rule is on |
| `create_activities` | a Coach (their activities wait for approval) |
| `approve_activities` | a Co-Host (for activities given only to their Units) |
| `grade` | a Coach; a Co-Host when `co_host_view_submissions` is on |
| `manage_slots` (public) | a Co-Host, when `co_host_manages_slots` is on |
| `publish_activities` (public) | a Co-Host |
| `give_feedback` (public) | a Coach |

Pages for another role answer `403` with a message; people outside the group get `404`.

## 8. Create and leave

### `POST /api/groups` (multipart)

`name` (≤ 40), `description` (20–1000), `category` (one of the categories), `privacy`, `organization`
(the institution or company name, required for `private`), `cover` (optional JPG or PNG, ≤ 5 MB).
Answers `201 { "id" }`; the creator is its Primary Host. Throttled to 10 a minute.

- **Public**: any signed-in, onboarded user. Always a community group (`kind: community`, no `organization`).
- **Private**: verified Hosts only (`403` otherwise). It belongs to an institution or company
  (`kind: school` in the database, shown as "organization" in the app; the value isn't renamed yet).
- `kind` is set by the server from `privacy`; a `kind` the client sends is ignored.

The app then saves the group's rules with `PUT /api/groups/{id}/welcome` (`docs/api-group-settings.md`),
as the last part of the "Create group" Rules step.

### `DELETE /api/groups/{id}/membership`

Leaves the group (`204`). `409` for the Primary Host, who transfers the group first.

## 9. Explore public groups

Status: **not built yet**. The frontend answers from `Frontend/src/mockdata/publicGroups.js` (`USE_MOCK_EXPLORE`
in `groups.api.js`) until Russel adds these endpoints.

### `GET /api/groups/explore`

Any signed-in, onboarded user. Every **active public** group that has **launched** (`launch.launched_at` set:
20 members besides its Primary Host) with `listed_in_discover` on, that the user is **not** an active member of,
most members first. Private groups never appear.

```json
{
  "groups": [{
    "id": 12,
    "name": "Manila Toastmasters Circle",
    "tagline": "Weekly impromptu rounds for working professionals.",
    "category": "Public speaking",
    "kind": "community",
    "organization": null,
    "cover_url": null,
    "logo_url": null,
    "member_count": 64,
    "primary_host": "Carlo Mendoza",
    "open_activities": 2,
    "has_pending_request": false
  }],
  "categories": ["Public speaking", "Debate", "Storytelling"]
}
```

- `open_activities`: activities in the `open` state right now (shows the group is active).
- `has_pending_request`: the user already asked and the Primary Host hasn't decided yet.
- `categories`: the categories that appear in `groups`, for the filter chips.

### `POST /api/groups/{id}/join-request { message? }`

Asks to join a listed public group without a code. `message` is optional (up to 300 characters) and shown to
the Primary Host with the request (section 5).

- A pending request is made (or the existing one kept) → `201 { "status": "requested", "group_id": 12 }`
- Already an active member → `200 { "status": "member", "group_id": 12 }`
- `404` when the group isn't public, isn't listed, or isn't active. `422 errors.message` when too long.
  Throttled to 10 a minute.

### `DELETE /api/groups/{id}/join-request`

Withdraws the user's pending request (`204`). `409` when it was already approved or declined. The app asks
for confirmation first.

## Sample data

`php artisan db:seed --class=SampleGroupsSeeder` asks for an email and puts **that existing account** into
eight groups, one for every role view:

| Group | Privacy | Your role |
|---|---|---|
| ACLC Speech Center | private | Primary Host (3 Units, staff and Unit requests, activities, grades, a Coach's activity to approve, announcements, welcome screen) |
| ACLC Debate Society | private | Co-Host (2 Units, join requests, a Coach's activity to approve) |
| Bulacan Speakers Guild | private | Coach (submissions to grade, your own activity waiting for approval) |
| ACLC Communication Arts | private | Member (graded and published results, leaderboard, open activities) |
| Sta. Maria Open Mic | public | Primary Host (join requests with messages, a Coach Question to publish, slots and waitlist, the Feed) |
| Bulacan Open Mic | public | Co-Host (a Question to publish, a closed activity ready for the Feed) |
| Malolos Open Mic | public | Coach (your activities: open with submissions to give feedback on, published, waiting, draft) |
| Open Mic Mondays | public | Member (your slots and submissions with feedback, a scheduled activity you watch; the welcome screen shows first) |

Submissions get a sample Brain analysis (pillar and factor scores, transcript, delivery numbers).

Everyone else in them is a sample person with an `@sample.khameo.test` email and a random password, so nobody
can log in as them. Running it again resets the same groups (same ids, same links) instead of adding new
ones. The chosen account also becomes a verified Host (it's a Primary Host), which shows "Create group".
Set `SEED_USER_EMAIL` in `.env` to skip the question.
