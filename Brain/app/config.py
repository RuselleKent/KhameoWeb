"""Brain settings, read from environment variables or the .env file in the Brain folder.

Every value can be changed without touching code: locally in .env, on the server in its environment settings.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # "local" on your computer, "production" on the server. Dev-only routes exist only in "local".
    environment: str = "local"

    # Google AI Studio key. Empty means every Gemini feature answers 503.
    gemini_api_key: str = ""
    # Text and documents (setup AI, scoring, feedback).
    text_model: str = "gemini-3.8-flash"
    # How hard the text model thinks: minimal, low, medium or high ("" = the model's default, which is slow).
    text_thinking_level: str = "low"
    # Real-time transcription during the simulation.
    live_model: str = "gemini-3.5-transcribe-live"
    # Accurate transcription of the saved recording, with word timings (scoring).
    transcribe_model: str = "gemini-3.5-transcribe"

    # Laravel sends this in the X-Brain-Key header on every server-to-server call.
    brain_api_key: str = ""
    # Laravel signs live-session tickets with this; the Brain checks them. Different from the API key.
    ticket_secret: str = ""
    # How long a ticket can be used to open a live session after Laravel makes it.
    ticket_ttl_seconds: int = 120

    # ---- Live transcription (the simulation) ----
    # Language hints for the live model. Both, so Taglish switching mid-sentence is expected.
    live_languages: list[str] = ["fil-PH", "en-PH"]
    # Gemini Live API version the live model is served on.
    live_api_version: str = "v1alpha"
    # A live Gemini stream is limited to about 10 minutes, so the Brain switches to a fresh one in a quiet
    # moment after this many seconds of audio, and no later than live_rollover_max_seconds.
    live_rollover_seconds: int = 480
    live_rollover_max_seconds: int = 560
    # The longest one run may record (the setup allows up to 90 minutes).
    live_max_minutes: int = 95
    # Where recordings and transcripts are kept until Phase 4 moves them to storage.
    recordings_dir: str = "recordings"
    # Local only: where the dev document routes save slide pictures so the Brain can serve them.
    dev_files_dir: str = "dev-files"
    # Web pages allowed to open a live session (the frontend). Empty means any, only when local.
    allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8001",
        "http://127.0.0.1:8001",
    ]

    @property
    def is_local(self) -> bool:
        return self.environment == "local"

    @property
    def gemini_enabled(self) -> bool:
        return bool(self.gemini_api_key.strip())

    def problems(self) -> list[str]:
        """Settings that must be filled in before the Brain may run outside your computer."""
        if self.is_local:
            return []
        missing = [
            name.upper()
            for name in ("gemini_api_key", "brain_api_key", "ticket_secret")
            if not getattr(self, name).strip()
        ]
        if not self.allowed_origins:
            missing.append("ALLOWED_ORIGINS")
        if self.ticket_secret and self.ticket_secret == self.brain_api_key:
            missing.append("TICKET_SECRET must differ from BRAIN_API_KEY")
        return missing


@lru_cache
def get_settings() -> Settings:
    return Settings()