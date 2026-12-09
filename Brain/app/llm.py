"""The only file that talks to Gemini for text and documents.

`ask_json` sends a prompt (and optionally a file) and returns the answer already checked against a Pydantic
model. Busy or rate-limited answers (429, 500, 503) are retried with waits that don't block the server.
The live transcription (Phase 2) has its own connection in app/live/.
"""

import asyncio
import logging
import time
from typing import TypeVar

from google import genai
from google.genai import errors, types
from pydantic import BaseModel, ValidationError

from app.config import get_settings

logger = logging.getLogger("brain.llm")

Shape = TypeVar("Shape", bound=BaseModel)

SYSTEM = (
    "You are the AI inside KHAMEO, a public-speaking practice app for students in the Philippines. "
    "Students speak English, Filipino, or both (Taglish). Answer only with JSON in the requested shape. "
    "Never invent facts that are not in the student's material."
)

RETRY_STATUS = {429, 500, 503}
RETRY_WAITS = (2, 5, 10)  # seconds before the 2nd, 3rd and 4th try


class LLMUnavailable(Exception):
    """Gemini is off (no key), unreachable, or kept failing. The route answers 503."""


class LLMBadAnswer(Exception):
    """Gemini answered, but not in the requested shape. The route answers 502."""


_client: genai.Client | None = None


def get_client() -> genai.Client:
    global _client
    settings = get_settings()
    if not settings.gemini_enabled:
        raise LLMUnavailable("GEMINI_API_KEY is not set.")
    if _client is None:
        _client = genai.Client(api_key=settings.gemini_api_key)
    return _client

def thinking_config(model: str, level: str) -> types.ThinkingConfig | None:
    """How hard the model thinks. Gemini 2.x models only know a thinking budget, so they get the smallest one."""
    if not level:
        return None
    if model.startswith("gemini-2"):
        return types.ThinkingConfig(thinking_budget=0 if "lite" in model or level in ("minimal", "low") else -1)
    return types.ThinkingConfig(thinking_level=level.upper())

async def ask_json(
    prompt: str,
    shape: type[Shape],
    *,
    file: types.Part | None = None,
    temperature: float = 0.3,
    model: str | None = None,
) -> Shape:
    settings = get_settings()
    client = get_client()
    contents: list = [file, prompt] if file is not None else [prompt]
    config = types.GenerateContentConfig(
        system_instruction=SYSTEM,
        response_mime_type="application/json",
        response_schema=shape,
        temperature=temperature,
        # Newer Gemini models think before answering, and on their default level that can take a minute.
        # Sectioning and question writing don't need deep thinking, so they answer in seconds.
        thinking_config=thinking_config(model or settings.text_model, settings.text_thinking_level),
    )

    for attempt, wait in enumerate((0, *RETRY_WAITS), start=1):
        if wait:
            await asyncio.sleep(wait)
        started = time.monotonic()
        try:
            response = await client.aio.models.generate_content(
                model=model or settings.text_model, contents=contents, config=config
            )

        except errors.APIError as error:
            if error.code in RETRY_STATUS and attempt <= len(RETRY_WAITS):
                logger.warning("Gemini %s on try %s, trying again in %ss.", error.code, attempt, RETRY_WAITS[attempt - 1])
                continue
            raise LLMUnavailable(f"Gemini failed ({error.code}): {error.message}") from error
        except Exception as error:  # network problems
            if attempt <= len(RETRY_WAITS):
                logger.warning("Gemini unreachable on try %s: %s", attempt, error)
                continue
            raise LLMUnavailable(f"Gemini is unreachable: {error}") from error

        if isinstance(response.parsed, shape):
            return response.parsed
        try:
            return shape.model_validate_json(response.text or "")
        except ValidationError as error:
            raise LLMBadAnswer(f"Gemini answered in the wrong shape: {error}") from error

    raise LLMUnavailable("Gemini kept failing.")  # not reached; keeps type checkers happy