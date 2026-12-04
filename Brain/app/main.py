"""KHAMEO Brain: the AI service (generative AI + real-time transcription). Laravel and the browser call it;
it never talks to the database directly.

    GET  /health              public: is it up, is Gemini on, which models
    GET  /v1/ping             Laravel checks it can reach the Brain with its key
    WS   /v1/live?ticket=…    the simulation: microphone audio in, live words out (see app/live/session.py)
    POST /v1/dev/ticket       local only: make a live-session ticket for testing
    POST /v1/dev/gemini       local only: ask Gemini one tiny question to prove the key and model work
    GET  /v1/dev/live         local only: a test page for live transcription
    POST /v1/documents/…      slides or a script in, sections out (see app/documents/routes.py)
    POST /v1/questions        practice questions with hints from a topic and description (see app/questions.py)

Run it: uvicorn app.main:app --reload --port 8001   (try it at http://localhost:8001/docs)
"""

import logging
from contextlib import asynccontextmanager
from typing import Callable

from fastapi import Depends, FastAPI, HTTPException, Request, WebSocket
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel, Field

from app import llm
from app.auth import make_ticket, read_ticket, require_api_key, TicketError
from app.config import Settings, get_settings
from app.documents.readers import DocumentError
from app.documents.routes import router as documents_router
from app.live.session import LiveSession
from app.questions import router as questions_router
from app.live.test_page import PAGE
from app.live.transcriber import Transcriber, gemini_transcriber

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("brain")


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    problems = settings.problems()
    if problems:
        raise RuntimeError("The Brain can't start in production without: " + ", ".join(problems))
    logger.info(
        "Brain starting (%s). Gemini: %s.", settings.environment, "on" if settings.gemini_enabled else "OFF"
    )
    yield


app = FastAPI(title="KHAMEO Brain", version="0.1.0", lifespan=lifespan)

# The frontend calls /health (and /v1/dev/… locally) straight from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# ---- Errors, in the same shape as Laravel's, so Laravel can pass them on ----


@app.exception_handler(HTTPException)
async def http_error(_: Request, error: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=error.status_code, content={"message": error.detail})


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    fields: dict[str, list[str]] = {}
    for item in error.errors():
        name = ".".join(str(part) for part in item["loc"] if part not in ("body", "query"))
        fields.setdefault(name or "request", []).append(item["msg"])
    return JSONResponse(status_code=422, content={"message": "Some fields are invalid.", "errors": fields})


@app.exception_handler(DocumentError)
async def document_error(_: Request, error: DocumentError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"message": error.message, "errors": {"file": [error.message]}})


@app.exception_handler(llm.LLMUnavailable)
async def llm_unavailable(_: Request, error: llm.LLMUnavailable) -> JSONResponse:
    logger.warning("%s", error)
    return JSONResponse(status_code=503, content={"message": "The AI is busy or unavailable. Try again."})


@app.exception_handler(llm.LLMBadAnswer)
async def llm_bad_answer(_: Request, error: llm.LLMBadAnswer) -> JSONResponse:
    logger.warning("%s", error)
    return JSONResponse(status_code=502, content={"message": "The AI gave an answer we couldn't use. Try again."})


# ---- Routes ----


@app.get("/health")
def health(settings: Settings = Depends(get_settings)) -> dict:
    return {
        "status": "ok",
        "environment": settings.environment,
        "gemini": "on" if settings.gemini_enabled else "off",
        "models": {
            "text": settings.text_model,
            "live": settings.live_model,
            "transcribe": settings.transcribe_model,
        },
    }


@app.get("/v1/ping", dependencies=[Depends(require_api_key)])
def ping() -> dict:
    return {"status": "ok"}


def local_only(settings: Settings = Depends(get_settings)) -> None:
    if not settings.is_local:
        raise HTTPException(status_code=404, detail="Not found.")


class DevTicketRequest(BaseModel):
    user_id: int = 1
    run_id: str = "dev-run"


@app.post("/v1/dev/ticket", dependencies=[Depends(local_only)])
def dev_ticket(request: DevTicketRequest, settings: Settings = Depends(get_settings)) -> dict:
    """Makes a live-session ticket the way Laravel will, so Phase 2 can be tested without Laravel."""
    if not settings.ticket_secret:
        raise HTTPException(status_code=503, detail="Set TICKET_SECRET in .env first.")
    claims = {"purpose": "live", "user_id": request.user_id, "run_id": request.run_id}
    ticket = make_ticket(claims, settings.ticket_secret, settings.ticket_ttl_seconds)
    try:
        read_ticket(ticket, settings.ticket_secret, "live")  # proves the round trip
    except TicketError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    return {"ticket": ticket, "expires_in": settings.ticket_ttl_seconds}


class GeminiCheck(BaseModel):
    reply: str = Field(description="One short sentence.")
    language: str = Field(description="The language of the student's line: English, Filipino or Taglish.")


@app.post("/v1/dev/gemini", dependencies=[Depends(local_only)])
async def dev_gemini() -> dict:
    """One tiny request to prove the key and the text model work."""
    answer = await llm.ask_json(
        'A student says: "Good morning po, today ipapakita ko yung thesis namin." '
        "Reply with a one-sentence greeting back, and name the language they used.",
        GeminiCheck,
    )
    return answer.model_dump()


app.include_router(documents_router)

app.include_router(questions_router)


# ---- Live transcription ----


def get_transcriber_factory() -> Callable[[Settings], Transcriber]:
    """Which speech-to-text provider live sessions use. Tests swap it for a fake."""
    return gemini_transcriber


@app.websocket("/v1/live")
async def live(
    websocket: WebSocket,
    ticket: str = "",
    settings: Settings = Depends(get_settings),
    make_transcriber: Callable[[Settings], Transcriber] = Depends(get_transcriber_factory),
) -> None:
    origin = websocket.headers.get("origin")
    if origin and settings.allowed_origins and origin not in settings.allowed_origins:
        await websocket.close(code=1008)  # a page we don't know
        return

    await websocket.accept()
    try:
        claims = read_ticket(ticket, settings.ticket_secret, "live")
    except TicketError as error:
        await websocket.send_json({"type": "error", "code": "bad_ticket", "message": str(error)})
        await websocket.close(code=4401)
        return
    if make_transcriber is gemini_transcriber and not settings.gemini_enabled:
        await websocket.send_json(
            {"type": "error", "code": "transcriber_unavailable", "message": "GEMINI_API_KEY is not set."}
        )
        await websocket.close(code=1011)
        return

    await LiveSession(websocket, str(claims["run_id"]), settings, make_transcriber).run()


@app.get("/v1/dev/live", dependencies=[Depends(local_only)], response_class=HTMLResponse)
def dev_live_page() -> str:
    return PAGE