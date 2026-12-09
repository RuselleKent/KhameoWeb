# Solo Practice · After recording (API)

What the screens after recording need from Laravel: the saved recording, its evaluation, the report, Practice History and comparing two attempts.
The frontend calls these from `Frontend/src/features/practice/report/report.api.js`. While its `USE_MOCK` is `true`, `report.mock.js` answers instead with the same shapes.

- All routes need the signed-in user. A session that isn't yours answers **404**.
- Times are in milliseconds (`*_ms`). Dates are ISO 8601.
- **Audio is stream-only.** Every audio `url` is a short-lived signed URL for playing in the page (HTTP range requests, `Content-Disposition: inline`). Never offer a download.
- `mode` is `visual` (Guided · Visual outlines), `memorized` (Guided · Memorized script) or `question` (Practice question).

## Status of a recording

| status | Meaning |
|---|---|
| `saved` | Recorded, not sent for evaluation yet (shown as **Pending** in the history) |
| `processing` | Being evaluated |
| `evaluated` | The report is ready (shown as **Completed**) |
| `failed` | The evaluation failed. The recording is kept and can be retried |

## 1. Recording saved

### GET `/api/practice/sessions/{id}/recording` → Recording

```json
{
  "session_id": "…",
  "title": "Thesis defense run-through",
  "mode": "visual",
  "attempt": 1,
  "recorded_at": "2026-12-04T15:20:00Z",
  "length_ms": 975000,
  "status": "saved",
  "preview": { "url": "https://…signed…", "seconds": 30 }
}
```

`preview` covers only the first 30 seconds. The full recording plays only after evaluation, inside the report. A discarded recording answers **404**.

### POST `/api/practice/sessions/{id}/evaluate` → Evaluation

Sends the recording to the Brain for evaluation and returns `status: "processing"`. A recording that was already sent answers **409**.

### DELETE `/api/practice/sessions/{id}/recording` → 204

"Discard recording" deletes the audio for good. There is no undo.

## 2. Evaluating

### GET `/api/practice/sessions/{id}/evaluation` → Evaluation

The page polls this every few seconds while `status` is `processing`.

```json
{
  "session_id": "…",
  "status": "processing",
  "step": "transcribe",
  "step_number": 2,
  "total_steps": 3,
  "seconds_left": 60,
  "retry_count": 0,
  "failure": null
}
```

- `step` is `upload` (Recording uploaded), `transcribe` (Transcribing, English and Filipino) or `score` (Scoring on four pillars). It is `null` when not processing.
- When failed, `failure` is `{ "code": "too_quiet" | "no_speech" | "too_short" | "connection" | "service" }`. The frontend writes the message and the tips for each code.
- `retry_count` is the number of retries so far. When a retry fails again, the page shows "Evaluation failed again".

### POST `/api/practice/sessions/{id}/retry` → Evaluation

Puts a `failed` evaluation back to `processing`. Anything that isn't `failed` answers **409**.

## 3. The report

### GET `/api/practice/sessions/{id}/report` → Report

A session that isn't `evaluated` yet answers **409**. One report covers all three modes. A **part** is one section (visual, memorized) or one question (question).

```json
{
  "session_id": "…",
  "title": "Thesis defense run-through",
  "mode": "memorized",
  "recorded_at": "…",
  "presenter": { "name": "Jane Cruz" },
  "plan_ms": 900000,
  "used_ms": 920000,
  "score": 78,
  "score_basis": "Average of the section scores",
  "headline": "A clear story. Strengthen recall in Methods.",
  "summary": "Introduction, Problem and objectives, and Conclusion were delivered without cues…",
  "band": "developing",
  "weights": { "content": 30, "delivery": 25, "structure": 30, "engagement": 15 },
  "pillars": [{ "id": "content", "name": "Content", "score": 80, "note": "Main argument kept; limitations need detail" }],
  "metrics": {
    "pace_wpm": 132, "pace_target": { "min": 130, "max": 160 },
    "filler_words": 12, "filler_per_min": 0.8, "pauses": 14, "longest_pause_ms": 4200,
    "cue_openings": 3,
    "key_points": { "covered": 15, "total": 19 },
    "answered": { "count": 0, "total": 0 }
  },
  "audio": { "url": "https://…signed…", "duration_ms": 920000 },
  "parts": [Part],
  "carry_forward": [{ "title": "Objectives linked without cues", "text": "At 02:10, you connected…" }],
  "focus": [{ "title": "Rebuild the Methods sequence", "text": "At 06:18 and 07:42 you opened cues…" }],
  "next_step": { "title": "A focused next step, not a full restart", "text": "Review Methods, then…", "part": 2 }
}
```

- `band` is `strong`, `developing` or `needs_work`.
- `pillars` are always the four, in the order content, delivery, structure, engagement.
- `cue_openings` and `key_points` are for memorized only (0 otherwise). `answered` is for question only.
- `next_step.part` is the index of the part to practise.

**Part:**

```json
{
  "index": 0,
  "title": "Introduction",
  "question": null,
  "start_ms": 0, "end_ms": 110000, "plan_ms": 120000,
  "score": 82, "change": 5,
  "note": "No cues",
  "headline": "A confident, well-signposted opening",
  "summary": "You established the preparation challenge…",
  "pillars": [{ "id": "content", "name": "Content", "score": 84, "note": "Preparation challenge stated at 00:42." }],
  "metrics": { "pace_wpm": 128, "filler_words": 1, "filler_per_min": 0.5, "pauses": 2, "longest_pause_ms": 1300 },
  "key_points": [{ "text": "Presentation context", "recalled": true, "cue_opened": false }],
  "cue_openings": 0,
  "slides": [{ "number": 1, "title": "…", "image_url": null, "start_ms": 0, "end_ms": 48000, "score": 76 }],
  "transcript": [Line],
  "what_worked": { "at_ms": 42000, "text": "…" },
  "what_to_improve": { "at_ms": 78000, "text": "…" },
  "tip": { "text": "…", "drill": "2-minute drill · …" }
}
```

- `start_ms` and `end_ms` are session time. The page plays `report.audio` between them, so there is no separate audio per part.
- `change` is the score difference from your last attempt of the same template, or `null` when there's no earlier attempt.
- `note` is the short note in the overview table.
- `question` holds the question text in question mode. In that mode `title` is a short name for the question.
- `key_points` is filled for memorized only; `slides` for visual only.

**Line** (in the transcript):

```json
{
  "kind": "speech",
  "at_ms": 42000,
  "slide": 2,
  "text": "Students often rehearse alone, and um, feedback tends to come late.",
  "marks": [{ "kind": "filler", "text": "um" }],
  "note": { "kind": "coaching", "text": "Pause instead of “um” before the key claim." }
}
```

- `kind: "pause"` lines have `seconds` and an empty `text`.
- Each mark is `filler` or `long_sentence`. Its `text` is the exact words inside `text` that get highlighted.
- `note.kind` is `strength` or `coaching`.
- `slide` is set for visual only.

## 4. Practice History

### GET `/api/practice/history` → [History], newest first

| Query | Meaning |
|---|---|
| `search` | Part of the title (case-insensitive) |
| `from`, `to` | `YYYY-MM-DD`, both days included |
| `modes[]` | `visual`, `memorized`, `question` |
| `statuses[]` | `saved`, `processing`, `evaluated`, `failed` |

The history shows `saved` as `pending`, so the `status` in the response is `pending` for those.

```json
{ "id": "…", "title": "Elevator pitch v3", "mode": "visual", "recorded_at": "…", "length_ms": 108000, "score": 75, "status": "evaluated" }
```

`score` is `null` unless the session is `evaluated`.

### DELETE `/api/practice/sessions/{id}` → 204

Removes the session with its recording, transcript and evaluation. There is no undo.

## 5. Compare attempts

### GET `/api/practice/compare?a={id}&b={id}` → Comparison

Only two `evaluated` attempts can be compared; anything else answers **422**. `a` is the older attempt.

```json
{
  "a": { "id": "…", "title": "Elevator pitch v2", "recorded_at": "…", "length_ms": 116000, "score": 69, "feedback": "…", "audio": { "url": "…", "duration_ms": 116000 } },
  "b": { "…": "same as a" },
  "summary": "Content gained the most (+12)…",
  "pillars": [{ "id": "content", "name": "Content", "a": 70, "b": 82 }],
  "factors": [{ "id": "evidence", "name": "Supporting Evidence & Examples", "a": 70, "b": 80 }],
  "metrics": [{ "id": "pace_wpm", "name": "Pace", "unit": "wpm", "a": 147, "b": 138, "better": "target", "target": { "min": 130, "max": 160 } }]
}
```

- `factors` are the criteria inside the pillars that changed most, plus any that didn't move. Their ids are the ones in `activitySetup.js`.
- `metrics[].better` says which direction counts as an improvement: `lower`, `higher`, or `target` (inside `target`).
