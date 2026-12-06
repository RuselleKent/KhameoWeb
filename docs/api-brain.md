# API contract: Brain (AI service)

The Brain is KHAMEO's AI service (`Brain/`, Python FastAPI). It runs on its own server.

- **Laravel → Brain** over HTTP, with the `X-Brain-Key` header (`BRAIN_API_KEY`).
- **Browser → Brain** only for the live simulation, over a WebSocket, with a ticket Laravel made.
- The Brain never reads the database. Laravel owns users, runs and permissions.

Errors over HTTP use Laravel's shape: `{ "message": "...", "errors": { "field": ["..."] } }`.

| Status | Meaning |
|---|---|
| 401 | Missing or wrong `X-Brain-Key` |
| 422 | Invalid fields |
| 502 | Gemini answered in a shape we can't use; try again |
| 503 | Gemini busy or unavailable; try again |

## GET /health

Public. `{ "status": "ok", "environment": "local", "gemini": "on" | "off", "models": { "text", "live", "transcribe" } }`

## GET /v1/ping

Needs `X-Brain-Key`. `{ "status": "ok" }`. Laravel uses it to check the connection and key.

## Live simulation

### 1. Laravel: start a run (Russel; path proposed, agree on it)

`POST /api/practice/sessions/{session}/runs` (Laravel) creates a run and answers:

```json
{ "run_id": "run_8f2c", "brain_url": "wss://brain.example.com/v1/live", "ticket": "eyJ…", "expires_in": 120 }
```

The ticket is `base64url(JSON) + "." + base64url(HMAC-SHA256(that, TICKET_SECRET))`, with claims
`{ "purpose": "live", "user_id", "run_id", "exp" }`. PHP is in `Brain/README.md`. A reconnect asks Laravel for a
new ticket for the same `run_id`.

### 2. Browser: open the WebSocket

`{brain_url}?ticket={ticket}`. The page's origin must be in the Brain's `ALLOWED_ORIGINS`.

**Browser → Brain**

| Message | Meaning |
|---|---|
| binary frame | Microphone audio: raw PCM, 16-bit signed little-endian, mono, 16 kHz, about 100 ms (3,200 bytes) per frame |
| `{"type": "pause"}` | Stop recording until resume (audio sent while paused is ignored) |
| `{"type": "resume"}` | Continue the same recording |
| `{"type": "stop"}` | Finish: the Brain settles the last words and saves |

**Brain → Browser**

| Message | When |
|---|---|
| `{"type": "ready", "run_id", "resumed", "recorded_ms", "transcription"}` | Connected. `resumed`: this run already had audio (reconnect). `transcription: false`: recording works but live words are down for now |
| `{"type": "interim", "text"}` | Words still changing. Replace the previous interim text |
| `{"type": "final", "text", "language", "at_ms"}` | Settled words. Append. `at_ms`: recording time when they settled. `language` may be null |
| `{"type": "state", "state"}` | `live`, `paused`, `switching` (moving to a fresh stream, ~1 s), `saving` (after stop) |
| `{"type": "transcription", "available"}` | Live words stopped or came back. The recording continues either way |
| `{"type": "stopped", "recorded_ms", "segments"}` | Saved. The Brain closes the connection |
| `{"type": "error", "code", "message"}` | Then the Brain closes the connection |

**Error codes**

| Code | Close code | What the frontend does |
|---|---|---|
| `bad_ticket` | 4401 | Ask Laravel for a new ticket and connect again |
| `finished` | 1011 | The run is already saved: go to "Evaluating" |
| `replaced` | 1011 | The run was opened in another tab or connection: show "Opened somewhere else" |
| `too_long` | then `stopped` | The time limit was reached; the recording is saved |
| `transcriber_unavailable` | 1011 | Only when the Brain has no Gemini key (setup problem) |
| (origin refused) | 1008 | The page isn't allowed: configuration problem |

**Connection drops** (close code 1006 or similar, without `stopped`): ask Laravel for a new ticket for the same
`run_id` and connect again. The Brain answers `ready` with `resumed: true` and the `recorded_ms` so far, and keeps
adding to the same recording.

### 3. After stop

The Brain keeps `recordings/<run_id>/audio.wav` and `transcript.json`:

```json
{ "segments": [{ "text": "So ano, parang…", "language": null, "at_ms": 12400 }], "saved_at": 1796308239 }
```

Phase 4 transcribes `audio.wav` again for scoring (verbatim, word timings), stores the files, and tells Laravel.

## Sections from an uploaded file (setup)

The browser uploads to Laravel (`POST /api/practice/slides` or `/api/practice/scripts`, contract in
`Frontend/src/features/practice/setup/setup.api.js`). Laravel checks the user, stores the file, and passes it on to
the Brain as `multipart/form-data` with one field, `file`. The Brain keeps nothing.

An upload never fails because of the AI: when Gemini is off, slow (30 s) or failing, the Brain splits the file by
rules, answers `"ai": false` and adds a warning. Laravel passes `ai` and `warnings` on to the browser. A file the
Brain can't use answers **422** `{ "message", "errors": { "file": ["…"] } }` with a message for the person.

### POST /v1/documents/slides  (X-Brain-Key · .pptx or .pdf, up to 50 slides)
`{ "slides": [{ "number", "title", "text", "notes", "image_base64" }], "sections": [{ "title", "first_slide", "last_slide" }], "ai", "warnings": [{ "code", "message" }] }`
Laravel stores each picture (a 1600 px JPEG, or `null`) and answers the browser with `slides: [{ id, number, title, image_url }]`
and `sections: [{ id, title, slideIds, script: "", points: [] }]`. Warning codes: `ai_unavailable`, `no_text`, `no_pictures`, `some_pictures_missing`.

### POST /v1/documents/script  (X-Brain-Key · .docx, .txt, .md or .pdf, up to 20,000 words)
`{ "words", "sections": [{ "title", "script", "points": ["…"] }], "ai", "warnings" }`
`script` is the person's exact text for that section; `points` are 1–4 cues shown during the practice (never empty).
A script typed in the browser arrives in `POST /api/practice/sessions` with `content.file_id: null`.

### Local testing
`POST /v1/dev/documents/slides|script` work the same without a key, only when `ENVIRONMENT=local`, and return
`image_url` (served from `dev-files/`) instead of `image_base64`. `GET /v1/dev/documents` is a test page.