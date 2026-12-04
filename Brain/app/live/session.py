"""One live session: the browser streams microphone audio, the Brain records it and sends back live words.

Browser → Brain
    binary frames   raw PCM, 16-bit, mono, 16 kHz (about 100 ms each)
    {"type": "pause"} / {"type": "resume"} / {"type": "stop"}
    {"type": "mark", "section": 2, "item": 4, "label": "Methods · Slide 5"}
                    the speaker moved to another section, slide or question; saved with the recording time
                    so scoring knows which words belong where (item is optional)
Brain → Browser
    {"type": "ready", "run_id", "resumed", "recorded_ms", "transcription": bool}
    {"type": "interim", "text"}                       words that may still change
    {"type": "final", "text", "language", "at_ms"}    settled words; at_ms = where in the recording
    {"type": "state", "state": "live" | "paused" | "switching" | "saving"}
    {"type": "transcription", "available": bool}      live words stopped or came back; recording goes on
    {"type": "stopped", "recorded_ms", "segments"}    audio.wav and transcript.json are saved
    {"type": "error", "code", "message"}              then the Brain closes the connection

Recording always wins: if live transcription can't start or drops, the session keeps recording
("transcription": false) and quietly retries every RETRY_SECONDS. The score comes from the saved audio anyway.

Every ~8 minutes, in a quiet moment, the Brain moves to a fresh Gemini stream (each is limited to ~10 minutes).
The old stream gets a few seconds to settle its last words, so nothing is lost at the switch.

One run has at most one open session: a second connection to the same run (another tab, a reconnect before the
old connection noticed it dropped) takes over, and the old one gets {"type": "error", "code": "replaced"}.
"""

import asyncio
import contextlib
import json
import logging
import time
from pathlib import Path
from typing import Callable

from fastapi import WebSocket, WebSocketDisconnect

from app.config import Settings
from app.live.audio import Recorder, loudness
from app.live.transcriber import Transcriber, TranscriberError, TranscriptEvent

logger = logging.getLogger("brain.live")

QUIET = 500  # loudness under this counts as a pause in speech
SETTLE_SECONDS = 5  # how long an old stream may take to send its last words
RETRY_SECONDS = 15  # how often to try live transcription again after it failed
TAKEOVER_SECONDS = 10  # how long a new connection waits for the old one to close

# The open session of each run, in this Brain process. Run the Brain with one worker.
ACTIVE: dict[str, "LiveSession"] = {}


class LiveSession:
    def __init__(
        self,
        websocket: WebSocket,
        run_id: str,
        settings: Settings,
        make_transcriber: Callable[[Settings], Transcriber],
    ):
        self.websocket = websocket
        self.run_id = run_id
        self.settings = settings
        self.make_transcriber = make_transcriber
        self.folder = Path(settings.recordings_dir) / _safe(run_id)
        self.transcript_path = self.folder / "transcript.json"
        self.segments, self.marks = _load(self.transcript_path)
        self.recorder: Recorder | None = None
        self.transcriber: Transcriber | None = None
        self.stream_started_at = 0.0  # recorder seconds when the current stream opened
        self.paused = False
        self.transcribing = False  # False while live transcription is down (recording goes on)
        self.retrying = False
        self.last_attempt = 0.0
        self.closed = asyncio.Event()
        self.replaced = asyncio.Event()
        self.background: set[asyncio.Task] = set()

    async def run(self) -> None:
        old = ACTIVE.get(self.run_id)
        if old is not None:
            await old.take_over()
        ACTIVE[self.run_id] = self
        try:
            await self._run()
        finally:
            if ACTIVE.get(self.run_id) is self:
                del ACTIVE[self.run_id]
            self.closed.set()

    async def take_over(self) -> None:
        """Another connection opened the same run: close this one and wait until it has let go."""
        self.replaced.set()
        await self._fail("replaced", "This run was opened somewhere else.")
        with contextlib.suppress(asyncio.TimeoutError):
            await asyncio.wait_for(self.closed.wait(), timeout=TAKEOVER_SECONDS)

    async def _run(self) -> None:
        if (self.folder / "audio.wav").exists():
            await self._fail("finished", "This run is already finished.")
            return
        resumed = (self.folder / "audio.pcm").exists()
        self.recorder = Recorder(self.folder)
        await self._try_open_stream()

        await self._send(
            {
                "type": "ready",
                "run_id": self.run_id,
                "resumed": resumed,
                "recorded_ms": self.recorder.milliseconds,
                "transcription": self.transcribing,
            }
        )
        try:
            stopped = await self._read_browser()
        finally:
            await self._shut_down()
        if stopped:
            self.recorder.finish()
            await self._send(
                {"type": "stopped", "recorded_ms": self.recorder.milliseconds, "segments": len(self.segments)}
            )
            with contextlib.suppress(Exception):
                await self.websocket.close()

    # ---- Browser ----

    async def _read_browser(self) -> bool:
        """Returns True when the browser pressed Stop, False when it disconnected (it may come back)."""
        limit = self.settings.live_max_minutes * 60
        replaced = asyncio.create_task(self.replaced.wait())
        try:
            while True:
                message = await self._next_message(replaced)
                if message is None:
                    return False
                if await self._handle(message, limit):
                    return True
        finally:
            replaced.cancel()

    async def _next_message(self, replaced: asyncio.Task) -> dict | None:
        """The browser's next message, or None when it left or another connection took over the run."""
        receive = asyncio.create_task(self.websocket.receive())
        await asyncio.wait({receive, replaced}, return_when=asyncio.FIRST_COMPLETED)
        if not receive.done():
            receive.cancel()
            return None
        try:
            message = receive.result()
        except (WebSocketDisconnect, RuntimeError):
            return None
        return None if message["type"] == "websocket.disconnect" else message

    async def _handle(self, message: dict, limit: float) -> bool:
        """Handles one message. True when the session should stop and save."""
        if message.get("bytes") is not None:
            if not self.paused:
                await self._audio(message["bytes"])
            if self.recorder.seconds >= limit:
                await self._send({"type": "error", "code": "too_long", "message": "The time limit was reached."})
                return True
            return False

        payload = _payload(message.get("text"))
        command = payload.get("type")
        if command == "mark":
            self._mark(payload)
            return False
        if command == "stop":
            await self._send({"type": "state", "state": "saving"})  # the last words take ~2 s to settle
            return True
        if command == "pause" and not self.paused:
            self.paused = True
            await self._close_stream()  # an idle stream would time out anyway
            await self._send({"type": "state", "state": "paused"})
        elif command == "resume" and self.paused:
            self.paused = False
            await self._send({"type": "state", "state": "live"})
            await self._try_open_stream(announce=True)
        return False

    def _mark(self, payload: dict) -> None:
        section, item, label = payload.get("section"), payload.get("item"), payload.get("label", "")
        if not isinstance(section, int) or section < 0 or not (item is None or isinstance(item, int)):
            return  # ignore a broken marker rather than end the session
        mark = {"at_ms": self.recorder.milliseconds, "section": section, "item": item, "label": str(label)[:120]}
        self.marks.append(mark)
        _save(self.transcript_path, self.segments, self.marks)

    async def _audio(self, pcm: bytes) -> None:
        """Records the chunk (always) and passes it to live transcription (when it's up)."""
        self.recorder.write(pcm)
        if self.transcriber is None:
            self._maybe_retry()
            return
        await self._maybe_switch(pcm)
        if self.transcriber is None:
            return
        try:
            await self.transcriber.send(pcm)
        except Exception as error:  # the stream dropped: open a new one and keep going
            logger.warning("Live stream dropped (%s); opening a new one.", error)
            await self._switch()

    # ---- Transcription streams ----

    async def _open_stream(self) -> None:
        transcriber = self.make_transcriber(self.settings)
        await transcriber.start()
        self.transcriber = transcriber
        self.stream_started_at = self.recorder.seconds
        self._spawn(self._forward(transcriber))

    async def _try_open_stream(self, announce: bool = False) -> bool:
        """Opens live transcription; on failure the session keeps recording and retries later."""
        self.last_attempt = time.monotonic()
        try:
            await self._open_stream()
        except TranscriberError as error:
            logger.warning("%s", error)
            await self._set_transcribing(False, announce)
            return False
        await self._set_transcribing(True, announce)
        return True

    async def _set_transcribing(self, available: bool, announce: bool) -> None:
        changed = available != self.transcribing
        self.transcribing = available
        if announce and changed:
            await self._send({"type": "transcription", "available": available})

    def _maybe_retry(self) -> None:
        if self.paused or self.retrying or time.monotonic() - self.last_attempt < RETRY_SECONDS:
            return
        self.retrying = True

        async def retry() -> None:
            try:
                if self.transcriber is None and not self.paused:
                    await self._try_open_stream(announce=True)
            finally:
                self.retrying = False

        self._spawn(retry())

    async def _close_stream(self) -> None:
        old, self.transcriber = self.transcriber, None
        if old is not None:
            self._spawn(self._settle(old))

    async def _maybe_switch(self, pcm: bytes) -> None:
        age = self.recorder.seconds - self.stream_started_at
        if age < self.settings.live_rollover_seconds:
            return
        if age >= self.settings.live_rollover_max_seconds or loudness(pcm) < QUIET:
            await self._switch()

    async def _switch(self) -> None:
        await self._send({"type": "state", "state": "switching"})
        await self._close_stream()
        await self._try_open_stream(announce=True)
        await self._send({"type": "state", "state": "live"})

    async def _settle(self, transcriber: Transcriber) -> None:
        """Lets a closing stream send its last words, then closes it."""
        await transcriber.finish()
        await asyncio.sleep(SETTLE_SECONDS)
        await transcriber.close()

    async def _forward(self, transcriber: Transcriber) -> None:
        async for event in transcriber.events():
            await self._on_event(event)
        # The stream ended on its own (Gemini closed it): drop it so the next audio opens a fresh one.
        if self.transcriber is transcriber:
            logger.warning("Live stream closed by the provider; reopening.")
            self.transcriber = None
            self.last_attempt = 0.0
            await transcriber.close()

    async def _on_event(self, event: TranscriptEvent) -> None:
        if event.kind == "final":
            segment = {"text": event.text, "language": event.language, "at_ms": self.recorder.milliseconds}
            self.segments.append(segment)
            _save(self.transcript_path, self.segments, self.marks)
            await self._send({"type": "final", **segment})
        else:
            await self._send({"type": "interim", "text": event.text})

    # ---- Helpers ----

    def _spawn(self, coroutine) -> None:
        task = asyncio.create_task(coroutine)
        self.background.add(task)
        task.add_done_callback(self.background.discard)

    async def _shut_down(self) -> None:
        """Lets the current stream settle its last words, then stops everything."""
        if self.transcriber is not None:
            current, self.transcriber = self.transcriber, None
            await current.finish()
            await asyncio.sleep(min(SETTLE_SECONDS, 2))
            await current.close()
        if self.background:
            done, pending = await asyncio.wait(set(self.background), timeout=SETTLE_SECONDS)
            for task in pending:
                task.cancel()
        self.recorder.close()

    async def _send(self, message: dict) -> None:
        with contextlib.suppress(Exception):
            await self.websocket.send_json(message)

    async def _fail(self, code: str, text: str) -> None:
        await self._send({"type": "error", "code": code, "message": text})
        with contextlib.suppress(Exception):
            await self.websocket.close(code=1011)


def _payload(text: str | None) -> dict:
    try:
        payload = json.loads(text or "")
    except ValueError:
        return {}
    return payload if isinstance(payload, dict) else {}


def _safe(run_id: str) -> str:
    return "".join(character for character in run_id if character.isalnum() or character in "-_") or "run"


def _load(path: Path) -> tuple[list[dict], list[dict]]:
    """The segments and marks saved so far (a reconnect continues them)."""
    try:
        saved = json.loads(path.read_text())
        return saved.get("segments", []), saved.get("marks", [])
    except (OSError, ValueError, AttributeError):
        return [], []


def _save(path: Path, segments: list[dict], marks: list[dict]) -> None:
    content = {"segments": segments, "marks": marks, "saved_at": int(time.time())}
    path.write_text(json.dumps(content, ensure_ascii=False, indent=2))