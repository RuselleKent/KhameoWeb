# KHAMEO Brain

The AI service for KHAMEO: generative AI (Gemini) and real-time transcription of English, Filipino and
Taglish during the simulation. It runs on its own server, separate from Laravel.

```
Browser ──live audio (WebSocket + ticket)──▶ Brain ──▶ Gemini
Laravel ──HTTP (X-Brain-Key)───────────────▶ Brain ──▶ Gemini
```

## Run it on your Mac

```bash
cd Brain
source .venv/bin/activate          # Python 3.14
cp .env.example .env               # first time only, then fill it in
uvicorn app.main:app --reload --port 8001
```

- http://localhost:8001/health shows whether Gemini is on and which models are set.
- http://localhost:8001/docs lets you try every route.
- `POST /v1/dev/gemini` (in /docs) asks Gemini one tiny question: if it answers, your key and model work.

Laravel uses port 8000 and Vite 5173, so the Brain uses 8001.

## Settings (.env)

| Setting | What it is |
|---|---|
| `ENVIRONMENT` | `local` on your computer, `production` on the server (dev routes disappear) |
| `GEMINI_API_KEY` | From https://aistudio.google.com/apikey |
| `TEXT_MODEL`, `LIVE_MODEL`, `TRANSCRIBE_MODEL` | Gemini models, changeable without code |
| `BRAIN_API_KEY` | Laravel sends it as the `X-Brain-Key` header |
| `TICKET_SECRET` | Laravel signs live-session tickets with it (must differ from the API key) |

Make a secret with `python -c "import secrets; print(secrets.token_urlsafe(32))"`.
In production the Brain refuses to start if a key or secret is missing.

## Tickets (for Laravel)

Before a simulation, Laravel gives the browser a ticket that lets it open one live session for about two
minutes. Same format as the Brain's `app/auth.py`:

```php
function b64url(string $data): string { return rtrim(strtr(base64_encode($data), '+/', '-_'), '='); }

$claims = ['purpose' => 'live', 'user_id' => $user->id, 'run_id' => $run->id, 'exp' => time() + 120];
$body   = b64url(json_encode($claims));
$ticket = $body . '.' . b64url(hash_hmac('sha256', $body, config('services.brain.ticket_secret'), true));
```

## Live transcription (Phase 2)

Open http://localhost:8001/v1/dev/live, press **Start** and allow the microphone. Speak in English, Filipino
or Taglish: grey italic text is still changing, settled lines show where in the recording they were said.
**Stop** saves `recordings/<run>/audio.wav` and `transcript.json`.

- The browser connects to `ws://…/v1/live?ticket=…` and streams 16 kHz PCM; the messages are listed at the
  top of `app/live/session.py`.
- Gemini runs in VERBATIM mode, so fillers ("ano", "parang", "um") stay in the transcript.
- Every ~8 minutes, in a pause, the Brain moves to a fresh Gemini stream (each lasts about 10 minutes).
- Pause closes the stream; Resume opens a new one. A browser that drops and reconnects to the same run keeps
  adding to the same recording.

## Sections from slides and scripts (Phase 3)

Open http://localhost:8001/v1/dev/documents and upload slides (.pptx or .pdf) or a script (.docx, .txt, .md
or .pdf). The Brain reads the file, asks Gemini to group it into sections, and shows the result.

- The AI only answers with slide or paragraph numbers, a title and key points. The script is cut out of the
  person's own text, so the AI can't change a word of it.
- Every answer is checked and repaired. If Gemini is off, slow (30 s) or failing, the Brain splits the file by
  rules instead (divider slides or headings, else even parts) and says so in `warnings`. An upload never fails
  because of the AI; the person adjusts the sections by hand.
- Slide pictures: PDFs are drawn directly. PowerPoint files need LibreOffice
  (`brew install --cask libreoffice` on a Mac; the Docker image has it). Without it, PowerPoint slides come
  back without pictures and a warning suggests uploading a PDF.
- The dev routes save pictures in `dev-files/` (ignored by git) and serve them; the Laravel routes return
  them as base64 for Laravel to store. Routes and fields: `docs/api-brain.md`.

## Tests

```bash
pytest
```

The tests never call Gemini and never read your `.env`.

## Docker (for the server)

```bash
docker build -t khameo-brain .
docker run --env-file .env -p 8001:8001 khameo-brain
```

## Folders

| Folder | What goes there |
|---|---|
| `app/main.py` | Routes |
| `app/config.py` | Settings |
| `app/auth.py` | API key and tickets |
| `app/llm.py` | The only file that calls Gemini for text and documents |
| `app/live/` | Real-time transcription (Phase 2) |
| `app/documents/` | Reading slides and scripts (Phase 3) |
| `app/evaluation/` | Transcribing the saved recording and scoring (Phase 4) |