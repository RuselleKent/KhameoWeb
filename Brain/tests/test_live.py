"""Live sessions with a fake speech-to-text provider: no Gemini, no microphone."""

import asyncio
import json
from array import array

import pytest
from starlette.websockets import WebSocketDisconnect

from app.auth import make_ticket
from app.live import session as live_session
from app.live.transcriber import TranscriptEvent
from app.main import app, get_transcriber_factory
from tests.conftest import use_settings
from app.live.transcriber import TranscriberError, TranscriptEvent


SECRET = "test-ticket-secret"
CHUNK_SAMPLES = 1600  # 100 ms at 16 kHz


def loud_chunk() -> bytes:
    return array("h", [8000, -8000] * (CHUNK_SAMPLES // 2)).tobytes()


def quiet_chunk() -> bytes:
    return array("h", [0] * CHUNK_SAMPLES).tobytes()


class FakeTranscriber:
    """Says "interim" for every chunk and a final line for every 3 chunks."""

    made: list["FakeTranscriber"] = []

    def __init__(self, _settings):
        self.queue: asyncio.Queue = asyncio.Queue()
        self.chunks = 0
        self.finished = False
        self.closed = False
        FakeTranscriber.made.append(self)

    async def start(self):
        pass

    async def send(self, pcm):
        self.chunks += 1
        await self.queue.put(TranscriptEvent("interim", f"chunk {self.chunks}"))
        if self.chunks % 3 == 0:
            await self.queue.put(TranscriptEvent("final", f"ano, parang {self.chunks} chunks", "fil-PH"))

    async def finish(self):
        self.finished = True

    async def events(self):
        while True:
            event = await self.queue.get()
            if event is None:
                return
            yield event

    async def close(self):
        self.closed = True
        await self.queue.put(None)


@pytest.fixture
def live(client, tmp_path, monkeypatch):
    FakeTranscriber.made = []
    monkeypatch.setattr(live_session, "SETTLE_SECONDS", 0.05)
    monkeypatch.setattr(live_session, "RETRY_SECONDS", 0)
    settings = use_settings(recordings_dir=str(tmp_path))
    app.dependency_overrides[get_transcriber_factory] = lambda: FakeTranscriber
    return settings


def ticket(run_id="run-1"):
    return make_ticket({"purpose": "live", "user_id": 1, "run_id": run_id}, SECRET, ttl_seconds=60)


def receive_until(socket, kind):
    while True:
        message = socket.receive_json()
        if message["type"] == kind:
            return message
        assert message["type"] != "error", message


def test_bad_ticket_is_refused(client, live):
    with client.websocket_connect("/v1/live?ticket=nope") as socket:
        assert socket.receive_json()["code"] == "bad_ticket"


def test_unknown_page_is_refused(client, live):
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect(f"/v1/live?ticket={ticket()}", headers={"origin": "https://evil.example"}) as socket:
            socket.receive_json()


def test_without_gemini_key_live_is_unavailable(client, tmp_path):
    use_settings(recordings_dir=str(tmp_path))
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        assert socket.receive_json()["code"] == "transcriber_unavailable"


def test_record_transcribe_and_stop(client, live, tmp_path):
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        ready = socket.receive_json()
        assert ready == {"type": "ready", "run_id": "run-1", "resumed": False, "recorded_ms": 0, "transcription": True}
        for _ in range(6):
            socket.send_bytes(loud_chunk())
        final = receive_until(socket, "final")
        assert final["text"] == "ano, parang 3 chunks"  # fillers kept
        assert final["language"] == "fil-PH"
        socket.send_text(json.dumps({"type": "stop"}))
        stopped = receive_until(socket, "stopped")

    assert stopped["recorded_ms"] == 600
    assert stopped["segments"] == 2
    assert (tmp_path / "run-1" / "audio.wav").stat().st_size == 44 + 6 * CHUNK_SAMPLES * 2
    saved = json.loads((tmp_path / "run-1" / "transcript.json").read_text())
    assert [segment["text"] for segment in saved["segments"]] == ["ano, parang 3 chunks", "ano, parang 6 chunks"]
    assert FakeTranscriber.made[0].finished and FakeTranscriber.made[0].closed

def test_marks_are_saved_with_the_recording_time(client, live, tmp_path):
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        socket.receive_json()
        socket.send_bytes(loud_chunk())
        socket.send_bytes(loud_chunk())
        socket.send_text(json.dumps({"type": "mark", "section": 1, "item": 3, "label": "Problem · Slide 3"}))
        socket.send_text(json.dumps({"type": "mark", "section": "bad"}))  # ignored
        socket.send_bytes(loud_chunk())
        socket.send_text(json.dumps({"type": "stop"}))
        receive_until(socket, "stopped")

    saved = json.loads((tmp_path / "run-1" / "transcript.json").read_text())
    assert saved["marks"] == [{"at_ms": 200, "section": 1, "item": 3, "label": "Problem · Slide 3"}]

def test_pause_skips_audio_and_resume_opens_a_new_stream(client, live, tmp_path):
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        socket.receive_json()
        socket.send_bytes(loud_chunk())
        socket.send_text(json.dumps({"type": "pause"}))
        assert receive_until(socket, "state")["state"] == "paused"
        socket.send_bytes(loud_chunk())  # ignored while paused
        socket.send_text(json.dumps({"type": "resume"}))
        assert receive_until(socket, "state")["state"] == "live"
        socket.send_bytes(loud_chunk())
        socket.send_text(json.dumps({"type": "stop"}))
        stopped = receive_until(socket, "stopped")

    assert stopped["recorded_ms"] == 200
    assert len(FakeTranscriber.made) == 2


def test_long_session_switches_streams_in_a_quiet_moment(client, live):
    use_settings(recordings_dir=live.recordings_dir, live_rollover_seconds=1, live_rollover_max_seconds=3)
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        socket.receive_json()
        for _ in range(12):
            socket.send_bytes(loud_chunk())  # 1.2 s of speech: no quiet moment yet
        socket.send_bytes(quiet_chunk())  # a pause: switch now
        assert receive_until(socket, "state")["state"] == "switching"
        socket.send_text(json.dumps({"type": "stop"}))
        receive_until(socket, "stopped")

    assert len(FakeTranscriber.made) == 2
    assert FakeTranscriber.made[0].finished


def test_reconnect_continues_the_same_recording(client, live, tmp_path):
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        socket.receive_json()
        socket.send_bytes(loud_chunk())
        socket.send_bytes(loud_chunk())
        while receive_until(socket, "interim")["text"] != "chunk 2":
            pass  # wait until both chunks are in
    # the browser dropped without pressing Stop

    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        ready = socket.receive_json()
        assert ready["resumed"] is True and ready["recorded_ms"] == 200
        socket.send_bytes(loud_chunk())
        socket.send_text(json.dumps({"type": "stop"}))
        assert receive_until(socket, "stopped")["recorded_ms"] == 300

    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        assert socket.receive_json()["code"] == "finished"

class BrokenThenWorking(FakeTranscriber):
    """The first stream can't open; the next ones work."""

    async def start(self):
        if len(FakeTranscriber.made) == 1:
            raise TranscriberError("Gemini is down")


def test_recording_continues_when_transcription_is_down(client, live, tmp_path):
    app.dependency_overrides[get_transcriber_factory] = lambda: BrokenThenWorking
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        assert socket.receive_json()["transcription"] is False
        socket.send_bytes(loud_chunk())  # recorded, and triggers a retry
        assert receive_until(socket, "transcription") == {"type": "transcription", "available": True}
        socket.send_bytes(loud_chunk())
        socket.send_text(json.dumps({"type": "stop"}))
        assert receive_until(socket, "stopped")["recorded_ms"] == 200


class HangsUpAfterTwo(FakeTranscriber):
    """The provider closes the first stream by itself after two chunks."""

    async def send(self, pcm):
        await super().send(pcm)
        if self.chunks == 2 and self is FakeTranscriber.made[0]:
            await self.queue.put(None)


def test_stream_closed_by_the_provider_is_reopened(client, live):
    app.dependency_overrides[get_transcriber_factory] = lambda: HangsUpAfterTwo
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as socket:
        socket.receive_json()
        socket.send_bytes(loud_chunk())
        socket.send_bytes(loud_chunk())
        while receive_until(socket, "interim")["text"] != "chunk 2":
            pass
        for _ in range(6):
            socket.send_bytes(loud_chunk())  # the first may arrive while the new stream opens
        assert receive_until(socket, "final")["text"] == "ano, parang 3 chunks"  # from the second stream
        socket.send_text(json.dumps({"type": "stop"}))
        assert receive_until(socket, "stopped")["recorded_ms"] == 800
    assert len(FakeTranscriber.made) >= 2


def test_second_connection_takes_over_the_run(client, live, tmp_path):
    with client.websocket_connect(f"/v1/live?ticket={ticket()}") as first:
        first.receive_json()
        first.send_bytes(loud_chunk())
        while receive_until(first, "interim")["text"] != "chunk 1":
            pass
        with client.websocket_connect(f"/v1/live?ticket={ticket()}") as second:
            message = first.receive_json()
            while message["type"] != "error":
                message = first.receive_json()
            assert message["code"] == "replaced"
            ready = second.receive_json()
            assert ready["resumed"] is True and ready["recorded_ms"] == 100
            second.send_bytes(loud_chunk())
            second.send_text(json.dumps({"type": "stop"}))
            assert receive_until(second, "stopped")["recorded_ms"] == 200


def test_dev_page_is_local_only(client):
    assert "Live transcription test" in client.get("/v1/dev/live").text
    use_settings(environment="production", gemini_api_key="x")
    assert client.get("/v1/dev/live").status_code == 404