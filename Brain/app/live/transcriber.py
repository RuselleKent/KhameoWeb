"""Real-time speech-to-text. The session only uses the small Transcriber interface below, so the provider
can be swapped (for the benchmark, or if Gemini Live changes) by writing one more class.

GeminiTranscriber opens one Gemini Live stream in VERBATIM mode (fillers like "ano", "parang", "um" are kept;
SMART mode would delete them and break the filler score).
"""

import asyncio
import contextlib
import logging
from dataclasses import dataclass
from typing import AsyncIterator, Protocol

from google import genai
from google.genai import types

from app.config import Settings

logger = logging.getLogger("brain.live")


@dataclass
class TranscriptEvent:
    kind: str  # "interim": may still change · "final": settled
    text: str
    language: str | None = None


class Transcriber(Protocol):
    async def start(self) -> None: ...
    async def send(self, pcm: bytes) -> None: ...
    async def finish(self) -> None:
        """No more audio is coming: the provider should settle what it heard."""
    def events(self) -> AsyncIterator[TranscriptEvent]: ...
    async def close(self) -> None: ...


class TranscriberError(Exception):
    """The provider couldn't be reached or refused the stream."""


class GeminiTranscriber:
    def __init__(self, settings: Settings):
        self.settings = settings
        self._client = genai.Client(
            api_key=settings.gemini_api_key, http_options={"api_version": settings.live_api_version}
        )
        self._connection = None
        self._session = None
        self._closed = False

    async def start(self) -> None:
        config = types.LiveConnectConfig(
            response_modalities=["TEXT"],
            input_audio_transcription=types.AudioTranscriptionConfig(
                language_codes=self.settings.live_languages,
                mode=types.AudioTranscriptionConfigMode.VERBATIM,
            ),
        )
        try:
            self._connection = self._client.aio.live.connect(model=self.settings.live_model, config=config)
            self._session = await self._connection.__aenter__()
        except Exception as error:
            raise TranscriberError(f"Couldn't open Gemini Live: {error}") from error

    async def send(self, pcm: bytes) -> None:
        if self._session is not None and not self._closed:
            await self._session.send_realtime_input(
                audio=types.Blob(data=pcm, mime_type="audio/pcm;rate=16000")
            )

    async def finish(self) -> None:
        if self._session is not None and not self._closed:
            with contextlib.suppress(Exception):
                await self._session.send_realtime_input(audio_stream_end=True)

    async def events(self) -> AsyncIterator[TranscriptEvent]:
        # receive() ends after each "turn", so keep asking until the stream closes.
        while self._session is not None and not self._closed:
            got_any = False
            try:
                async for message in self._session.receive():
                    got_any = True
                    content = message.server_content
                    if message.go_away is not None:
                        logger.info("Gemini Live will close soon: %s", message.go_away.time_left)
                    if content is None:
                        continue
                    if content.interim_input_transcription and content.interim_input_transcription.text:
                        yield TranscriptEvent("interim", content.interim_input_transcription.text)
                    final = content.input_transcription
                    if final and final.text and final.text.strip():
                        yield TranscriptEvent("final", final.text.strip(), final.language_code)
            except Exception as error:
                if not self._closed:
                    logger.warning("Gemini Live stream ended: %s", error)
                return
            if not got_any:
                return

    async def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        if self._connection is not None:
            with contextlib.suppress(Exception):
                await asyncio.wait_for(self._connection.__aexit__(None, None, None), timeout=5)


def gemini_transcriber(settings: Settings) -> Transcriber:
    return GeminiTranscriber(settings)