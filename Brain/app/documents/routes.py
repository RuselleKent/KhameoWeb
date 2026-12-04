"""Document routes: an uploaded slide deck or script in, sections out.

    POST /v1/documents/slides        Laravel (X-Brain-Key): slides + pictures (base64 JPEG) + sections
    POST /v1/documents/script        Laravel (X-Brain-Key): the script cut into sections + key points
    POST /v1/dev/documents/slides    local only, no key: the same, pictures saved and served by the Brain
    POST /v1/dev/documents/script    local only, no key: the same as the real one
    GET  /v1/dev/files/{id}/{name}   local only: a saved slide picture
    GET  /v1/dev/documents           local only: a test page

The answer's `ai` is false when the AI was off or failing and the rule-based split was used; `warnings` then
says so, and the person adjusts the sections by hand. The Brain never keeps an uploaded file.
"""

import base64
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse

from app.auth import require_api_key
from app.config import Settings, get_settings
from app.documents.readers import MAX_BYTES, DocumentError
from app.documents.sectioning import Ask, default_ask
from app.documents.service import ScriptResult, SlidesResult, analyze_script, analyze_slides
from app.documents.test_page import PAGE

router = APIRouter()


def get_section_ask() -> Ask:
    """Which AI the sectioning asks. Tests swap it for a fake."""
    return default_ask


def local_only(settings: Settings = Depends(get_settings)) -> None:
    if not settings.is_local:
        raise HTTPException(status_code=404, detail="Not found.")


async def read_upload(file: UploadFile) -> tuple[bytes, str]:
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise DocumentError("The file is larger than 25 MB.")
    return data, file.filename or ""


def slides_payload(result: SlidesResult, image_urls: list[str | None] | None = None) -> dict:
    slides = []
    for index, slide in enumerate(result.slides):
        item = {"number": slide.number, "title": slide.title, "text": slide.text, "notes": slide.notes}
        if image_urls is None:
            image = result.images[index]
            item["image_base64"] = base64.b64encode(image).decode() if image else None
        else:
            item["image_url"] = image_urls[index]
        slides.append(item)
    return {
        "slides": slides,
        "sections": [{"title": title, "first_slide": first, "last_slide": last} for title, first, last in result.sections],
        "ai": result.ai,
        "warnings": result.warnings,
    }


def script_payload(result: ScriptResult) -> dict:
    return {
        "words": result.words,
        "sections": [{"title": title, "script": script, "points": points} for title, script, points in result.sections],
        "ai": result.ai,
        "warnings": result.warnings,
    }


# ---- For Laravel ----


@router.post("/v1/documents/slides", dependencies=[Depends(require_api_key)])
async def document_slides(file: UploadFile = File(...), ask: Ask = Depends(get_section_ask)) -> dict:
    data, name = await read_upload(file)
    return slides_payload(await analyze_slides(data, name, ask))


@router.post("/v1/documents/script", dependencies=[Depends(require_api_key)])
async def document_script(file: UploadFile = File(...), ask: Ask = Depends(get_section_ask)) -> dict:
    data, name = await read_upload(file)
    return script_payload(await analyze_script(data, name, ask))


# ---- Local testing without Laravel ----


@router.post("/v1/dev/documents/slides", dependencies=[Depends(local_only)])
async def dev_document_slides(
    request: Request,
    file: UploadFile = File(...),
    ask: Ask = Depends(get_section_ask),
    settings: Settings = Depends(get_settings),
) -> dict:
    data, name = await read_upload(file)
    result = await analyze_slides(data, name, ask)
    upload_id = uuid.uuid4().hex
    folder = Path(settings.dev_files_dir) / upload_id
    folder.mkdir(parents=True, exist_ok=True)
    urls: list[str | None] = []
    base = str(request.base_url).rstrip("/")
    for slide, image in zip(result.slides, result.images):
        if image is None:
            urls.append(None)
            continue
        (folder / f"slide-{slide.number}.jpg").write_bytes(image)
        urls.append(f"{base}/v1/dev/files/{upload_id}/slide-{slide.number}.jpg")
    return slides_payload(result, urls)


@router.post("/v1/dev/documents/script", dependencies=[Depends(local_only)])
async def dev_document_script(file: UploadFile = File(...), ask: Ask = Depends(get_section_ask)) -> dict:
    data, name = await read_upload(file)
    return script_payload(await analyze_script(data, name, ask))


@router.get("/v1/dev/files/{upload_id}/{name}", dependencies=[Depends(local_only)])
def dev_file(upload_id: str, name: str, settings: Settings = Depends(get_settings)) -> FileResponse:
    if not re.fullmatch(r"[0-9a-f]{32}", upload_id) or not re.fullmatch(r"slide-\d{1,3}\.jpg", name):
        raise HTTPException(status_code=404, detail="Not found.")
    path = Path(settings.dev_files_dir) / upload_id / name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Not found.")
    return FileResponse(path, media_type="image/jpeg")


@router.get("/v1/dev/documents", dependencies=[Depends(local_only)], response_class=HTMLResponse)
def dev_documents_page() -> str:
    return PAGE