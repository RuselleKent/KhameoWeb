# API: Solo Practice templates

The Template Library on Solo Practice (`/practice/templates`) has two tabs:

- **Practice Templates**: saved session setups (`/api/practice/templates`).
- **Criteria Templates**: saved evaluation criteria, meaning the four pillar weights and their factors (`/api/practice/criteria-templates`).

The setup's Criteria step (`/practice/new/setup/criteria`) lists the **same** criteria templates. Creating, editing or deleting one in either place shows up in the other. The frontend loads the list each time either screen opens, so the backend is the single source of truth.

All routes need a signed-in user (Sanctum cookie). Each user sees only their own templates. A template owned by someone else is a 404.

Frontend files: `Frontend/src/features/practice/practice.api.js` (practice templates) and `Frontend/src/features/practice/setup/setup.api.js` (criteria templates).

---

## Shapes

### Pillar

The same shape as a group activity's pillars, with no hand-graded custom criteria in Solo Practice.

```json
{
  "id": "content",
  "name": "Content",
  "short": "C",
  "weight": 30,
  "factors": [
    { "id": "relevance", "name": "Relevance", "description": "…", "on": true, "weight": 50 }
  ]
}
```

- `id` is one of `content`, `delivery`, `structure`, `engagement`. All four are always sent, in that order.
- The four `weight`s add up to 100.
- In each pillar, the `weight`s of the factors with `on: true` add up to 100. Factors that are on have a `weight` of at least 5.

### CriteriaTemplate

```json
{ "id": "criteria-1", "name": "Thesis defense focus", "pillars": [Pillar], "created_at": "2026-11-10T09:00:00.000Z" }
```

### Template (practice template)

```json
{
  "id": "template-2",
  "title": "Scholarship Interview Prep",
  "created_at": "2026-11-13T11:00:00.000Z",
  "duration_minutes": 30,
  "role": "Student",
  "audience": "Scholarship committee",
  "criteria": { "template_id": "criteria-1", "name": "Thesis defense focus" },
  "delivery": "visual | memorized | question"
}
```

`criteria` names the criteria template this setup uses. For the default weights it is `{ "template_id": null, "name": "Default" }`. `name` is always the criteria template's **current** name (join it on read, don't copy it), so a rename shows up here. Once that criteria template is deleted, it becomes Default.

---

## Criteria templates

### `GET /api/practice/criteria-templates`

`200` → `[CriteriaTemplate]`, newest first.

### `GET /api/practice/criteria-templates/{id}`

`200` → `CriteriaTemplate`. `404` when deleted. The frontend uses this for **Use** in the library (`/practice/new/setup?criteria={id}`), which starts a new setup with this template already picked on the Criteria step.

### `POST /api/practice/criteria-templates`

Body: `{ "name": "Thesis defense focus", "pillars": [Pillar] }`

`201` → `CriteriaTemplate`.

`422`:

- `errors.name`: empty, longer than 40 characters, or **"You already have a template with this name."** (case-insensitive, per user).
- `errors.pillars`: the pillars don't add up to 100%, or a pillar's factors don't add up to 100%.

### `PUT /api/practice/criteria-templates/{id}`

Body and `422`s are the same as POST. `200` → the updated `CriteriaTemplate`. `404` when deleted.

Sessions already recorded keep the weights they were scored with: copy the pillars onto the session when it's created, don't link them.

### `DELETE /api/practice/criteria-templates/{id}`

`204`. Sessions that used it keep their weights. Practice templates that used it go back to Default (`criteria_template_id = null`). The frontend asks for confirmation first.

---

## Practice templates

### `GET /api/practice/templates`

`200` → `[Template]`, newest first.

### `GET /api/practice/templates/{id}/setup`

`200` → the setup fields the "Set up your session" draft starts from (`title`, `duration`, `customDuration`, `delivery`, …). When the template uses a criteria template, it also includes:

```json
{
  "pillars": [Pillar],
  "criteria": { "source": "template", "templateId": "criteria-1", "name": "Thesis defense focus", "basedOn": null }
}
```

Leave both out for Default. `404` when the practice template is deleted.

### `DELETE /api/practice/templates/{id}`

`204`. Sessions already recorded with it stay in the history. The frontend asks for confirmation first.

Creating and editing practice templates (`/practice/templates/new`, `/practice/templates/{id}/edit`) isn't designed yet.
