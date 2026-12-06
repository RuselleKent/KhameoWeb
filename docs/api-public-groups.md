# Public groups API contract

Status: **built in Laravel**. Controllers in `Backend/app/Http/Controllers/Groups` (`ActivityController`,
`ActivitySlotController`, `FeedController`, `FeedbackController`), service
`Backend/app/Services/PublicActivityBoard.php`, tests in `Backend/tests/Feature/Groups/PublicGroupsTest.php`.
The frontend calls them from `Frontend/src/features/groups/public.api.js` and `activities.api.js`.

Conventions are the same as `docs/api-auth.md`. A public group has no Units. Its activities are short question
rounds with a fixed number of **slots**: each Member who takes a slot records one answer, and once the activity
closes a Host posts the takes to the group's **Feed**, where members clap and the Coach gives written feedback.
Recording a take and the AI analysis belong to Brain (`docs/api-brain.md`).

Roles:

| Role | Can |
| --- | --- |
| Primary Host | everything below, plus members (`docs/api-members.md`) and settings |
| Co-Host | publish activities, post to the Feed, manage slots when `co_host_manages_slots` is on |
| Coach | write activities (they wait for a Host when `coach_questions_need_publishing` is on), give feedback on their own activities |
| Member | take a slot or join the waitlist, watch, clap, see their own submissions |

## Data

**activities** (public columns): `questions` (1–3), `think_seconds` (0, 10, 15 or 30), `answer_seconds` (30, 60,
120, 180 or 300), `attempts`, `slot_count` (at most half the group's active members), `waitlist_enabled`,
`approval`, `results_published_at`. State is `draft`, `pending`, `scheduled`, `open`, `locked`, `published` or
`cancelled`.

**activity_slots**: `activity_id`, `group_member_id`, `slot_number` (`null` means on the waitlist), `joined_at`.
**activity_watchers**: who asked to be told when it opens. **submission_claps**: who clapped for a take.

## 1. `GET /api/groups/{id}/activities`

```json
{
  "member_count": 22, "max_slots": 11, "can_create": false, "can_publish": false, "can_manage_slots": false,
  "activities": [{
    "id": 42, "title": "Poetry & Spoken Word", "state": "scheduled", "approval": "approved", "review_note": null,
    "type": "Question · 1 prompt", "questions": ["Perform an original piece about home."],
    "think_seconds": 15, "answer_seconds": 240, "attempts": 3, "opens_at": "...", "due_at": "...",
    "results_published_at": null, "slot_count": 6, "taken": 0, "waitlist": 0, "waitlist_enabled": true,
    "submitted": 0, "no_attempt": 0, "claps": 0, "feedback_given": 0, "created_by": "Rina Villanueva", "mine": false,
    "my": { "slot_number": null, "waiting_position": null, "attempts_used": 0, "submission_id": null, "watching": false }
  }]
}
```

Members don't see drafts or activities waiting for review. A Coach sees their own drafts.

## 2. Create, review and publish

### `POST /api/groups/{id}/activities` and `PUT /api/groups/{id}/activities/{activityId}`

```json
{
  "title": "Lightning Talks", "questions": ["Teach us one thing you know well."],
  "think_seconds": 15, "answer_seconds": 120, "attempts": 2, "slot_count": 9,
  "waitlist_enabled": true, "due_at": "2026-12-11T15:59:00+00:00", "send": true
}
```

`title` ≤60, each question ≤150. `send: false` keeps it as a draft. A Host's sent activity goes live; a Coach's
waits as `pending` when the group needs it.

### `POST /api/groups/{id}/activities/{activityId}/approve` and `/request-changes { note }`

Primary Host, or a Co-Host who may publish. `request-changes` sends it back to the Coach with the note.

### `POST /api/groups/{id}/activities/{activityId}/cancel`

Cancels it. The app asks for confirmation first.

## 3. Slots

For the Primary Host, and a Co-Host when `co_host_manages_slots` is on.

### `GET /api/groups/{id}/activities/{activityId}/slots`

```json
{
  "activity": { "id": 28, "title": "Lightning Talks", "state": "open", "slot_count": 9, "waitlist_enabled": true, "...": "..." },
  "member_count": 21, "max_slots": 10, "can_manage": true, "can_publish": true,
  "slots": [{ "number": 1, "member": { "id": 1805, "name": "Aira Dela Cruz" }, "status": "Submitted", "joined_at": "..." }],
  "waitlist": [{ "id": 136, "name": "Liam Navarro", "joined_at": "..." }]
}
```

An empty slot has `member: null`.

### `PUT /api/groups/{id}/activities/{activityId}/slots { count }`

Between the number of slots taken and `max_slots`. With fewer slots, people move down into empty ones; with more,
the waitlist fills them in order.

### `POST /api/groups/{id}/activities/{activityId}/slots/{number}/release`

Frees a slot whose holder hasn't submitted; the next person on the waitlist takes it. `409` once they submitted.

### `POST /api/groups/{id}/activities/{activityId}/waitlist/promote`

Gives the first person on the waitlist a slot, adding one if needed. `409` when nobody waits or the activity is
at `max_slots`.

All three answer the same shape as `GET`.

## 4. Joining (Member)

- `POST /api/groups/{id}/activities/{activityId}/join`: takes the next open slot, or a waitlist place. `409` when
  the activity isn't open, or every slot is taken without a waitlist. Answers the activity card (`201` the first
  time).
- `DELETE /api/groups/{id}/activities/{activityId}/join`: gives the slot or place back; the waitlist moves up.
  `409` once they submitted.
- `POST` and `DELETE /api/groups/{id}/activities/{activityId}/watch`: "Notify me" for a scheduled activity.

## 5. Feed

### `POST /api/groups/{id}/activities/{activityId}/publish-results`

Primary Host or a Co-Host who may publish, once the activity is `locked`. Its takes go to the Feed.

### `GET /api/groups/{id}/feed?activity=&sort=newest|oldest&page=`

```json
{
  "activities": [{ "id": 39, "title": "Persuasive Minute", "published_at": "...", "posts": 8 }],
  "posts": [{
    "id": 790, "name": "Jane Cruz", "mine": true, "slot": 1, "activity_id": 39, "activity": "Persuasive Minute",
    "published_at": "...", "prompt": "Convince us to try one thing this week.", "duration_seconds": 34,
    "claps": 8, "clapped": true
  }],
  "total": 16, "page": 1, "per_page": 6
}
```

### `POST` and `DELETE /api/groups/{id}/feed/{submissionId}/clap`

Any member, on a published take. Answers `{ claps, clapped }`.

## 6. My submissions (Member)

### `GET /api/groups/{id}/my-submissions`

```json
{
  "submissions": [{
    "id": 790, "activity_id": 39, "title": "Persuasive Minute", "type": "Question · 1 prompt", "slot": 1,
    "submitted_at": "...", "duration_seconds": 34, "claps": 8, "published": true, "feedback_received": true
  }]
}
```

### `GET /api/groups/{id}/my-submissions/{submissionId}`

A row above plus `prompt`, `questions` and `feedback` (`{ text, coach, sent_at }` or `null`). Someone else's
submission answers `404`.

## 7. Feedback (Coach)

### `GET /api/groups/{id}/feedback-queue?activity=`

The Coach's activities with takes, and the takes of the chosen one (the first by default).

```json
{
  "activities": [{ "id": 35, "title": "Storytelling Night", "state": "open", "due_at": "...", "submitted": 4, "to_give": 3, "slot_count": 5, "taken": 5 }],
  "activity": { "id": 35, "title": "Storytelling Night", "questions": ["A small habit that changed you."] },
  "rows": [{ "id": 780, "member": "Sofia Ramos", "slot": 4, "submitted_at": "...", "duration_seconds": 285, "prompt": "...", "feedback": null, "feedback_at": null }],
  "given_total": 5, "max_length": 1000
}
```

### `PUT /api/groups/{id}/submissions/{submissionId}/feedback { text }`

The activity's Coach or the Primary Host. `text` ≤1000. The Member sees it in section 6.
