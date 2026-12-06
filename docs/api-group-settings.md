# Group settings API contract

Status: **built in Laravel**. Controllers in `Backend/app/Http/Controllers/Groups` (`GroupProfileController`,
`WelcomeScreenController`, `GroupAccessController`, `GroupDangerZoneController`, `GroupHistoryController`),
service `Backend/app/Services/GroupTransferService.php`, command `groups:delete-requested`, tests in
`Backend/tests/Feature/Groups/GroupSettingsTest.php`. The frontend calls them from
`Frontend/src/features/groups/settings.api.js`.

Conventions are the same as `docs/api-auth.md`. Everything here is for the group's **Primary Host**, for private
and public groups alike, except where a section says otherwise. Other members get `403`, people outside the group
`404`. Every change writes a line to the group's history (section 6).

## 1. Profile

### `GET /api/groups/{id}/profile`

```json
{
  "name": "ACLC Speech Center", "tagline": "Year-round speaking practice for ACLC students.",
  "description": "The speech and debate home of ACLC College of Sta. Maria.",
  "category": "Presentation skills", "categories": ["Presentation skills", "Debate", "..."],
  "cover_url": null, "logo_url": null, "privacy": "private", "kind": "school", "member_count": 28,
  "updated_at": "2026-10-29T01:51:25+00:00", "updated_by": "Jane Cruz"
}
```

### `POST /api/groups/{id}/profile` (multipart)

Fields: `name` (required, ≤40), `tagline` (≤120), `description` (≤1000), `category` (required, one of
`categories`), `cover` (JPG or PNG, ≤5 MB), `logo` (JPG or PNG, ≤2 MB), `remove_cover` and `remove_logo` (booleans). Answers the same shape as `GET`.

### `GET /api/groups/{id}/images/{kind}`

`kind` is `cover` or `logo`. Any member may load it. `404` when the group has none.

## 2. Welcome screen

### `GET /api/groups/{id}/welcome`

```json
{
  "enabled": true, "title": "Welcome to ACLC Speech Center",
  "message": "You’ve been added to your Unit...",
  "rules": [{ "id": "rule-1", "text": "Be kind. Keep every comment respectful." }],
  "mustAgree": true, "reagreeOnChange": true, "updated_at": "2026-11-14T01:51:25+00:00"
}
```

### `PUT /api/groups/{id}/welcome`

Same body as `GET` without `updated_at`. `title` ≤60, `message` ≤600, up to 10 rules of ≤120 characters.
When `reagreeOnChange` is on, every member has to agree again.

### `POST /api/groups/{id}/welcome/agree`

**Any member.** Records that the signed-in member agreed. `GET /api/groups/{id}` then answers
`welcome.needs_agreement: false` and the app stops showing the gate.

## 3. Access

### `GET /api/groups/{id}/access`

```json
{
  "staff_link": { "url": "http://localhost:5173/groups/join?code=VMMX-MMFX", "code": "VMMX-MMFX", "active": true },
  "joining": "approval",
  "rules": {
    "unit_links_need_approval": true, "invite_by_account": true, "members_see_list": true,
    "co_host_approve_requests": true, "co_host_post_announcements": true,
    "co_host_create_activities": true, "co_host_view_submissions": true
  },
  "updated_at": "2026-10-26T01:51:25+00:00"
}
```

A public group answers its own rules instead: `listed_in_discover`, `invite_link_admits`, `default_slots`,
`co_host_manages_slots`, `coach_questions_need_publishing`.

### `PATCH /api/groups/{id}/access { rules: { ... } }`

Send one or more rules. A rule that doesn't belong to this kind of group answers `422`.

### `POST /api/groups/{id}/staff-link`

Replaces the link with a new code. The old one stops working.

### `PATCH /api/groups/{id}/staff-link { active }`

Turns the link on or off.

## 4. Deletion

### `GET /api/groups/{id}/danger`

```json
{
  "group_name": "ACLC Speech Center",
  "deletion": null,
  "transfers": [],
  "candidates": [{ "id": 4, "name": "Andrea Lim", "role": "Co-Host" }]
}
```

`deletion` is `{ requested_at, deletes_at }` while a deletion is waiting.

### `POST /api/groups/{id}/deletion`

The app asks the host to type the group's name first. The group is deleted after 14 days by the daily
`groups:delete-requested` command. Members see a notice until then.

### `DELETE /api/groups/{id}/deletion`

Cancels it. Both answer the same shape as `GET`.

## 5. Ownership transfer

### `POST /api/groups/{id}/transfers { host_id, my_role, confirm_name }`

`host_id` is one of `candidates`. `my_role` is what the current Primary Host becomes once it is accepted:
`co_host`, `coach`, `member` or `leave`. Only one transfer waits at a time.

### `DELETE /api/groups/{id}/transfers/{transfer}`

The Primary Host cancels it.

### `POST /api/groups/{id}/transfers/{transfer}/accept` and `/decline`

**The person asked.** `GET /api/groups/{id}` answers `transfer_for_me` while one is waiting for them, and the app
shows a banner.

## 6. History

### `GET /api/groups/{id}/history?type=all|members|activities|settings&actor=&days=7|30|90|all&page=`

```json
{
  "events": [{
    "id": 143, "at": "2026-12-02T20:38:25+00:00", "type": "activities", "text": "Locked",
    "target": { "label": "Solution pitch", "url": "/groups/2/activities/5" }, "after": " at the deadline",
    "actor": "System"
  }],
  "total": 8, "page": 1, "per_page": 12, "actors": ["Jane Cruz"]
}
```

## 7. Summary

### `GET /api/groups/{id}/settings/summary`

When each settings page last changed, for the settings menu.

```json
{
  "profile_updated_at": "2026-10-29T01:51:25+00:00", "welcome_updated_at": "2026-11-14T01:51:25+00:00",
  "access_updated_at": "2026-10-26T01:51:25+00:00", "history_count": 15
}
```
