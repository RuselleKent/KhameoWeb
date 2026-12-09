"""Reads an uploaded file and splits it into sections: the work behind the document routes.

Reading the file, drawing the slide pictures and asking the AI run side by side, so a big deck takes about as
long as its slowest step. Only the AI is allowed to fail quietly (the rules take over); a file we can't read
raises DocumentError for the person to fix.
"""

import asyncio
from dataclasses import dataclass

from app.documents.images import slide_images
from app.documents.readers import DocumentError, Slide, read_script, read_slides
from app.documents.sectioning import Ask, section_script, section_slides

NO_PICTURES = {
    "code": "no_pictures",
    "message": "We couldn’t draw pictures of these slides, so only their titles will show. "
    "Upload your slides as a PDF to see them during your practice.",
}
SOME_PICTURES = {
    "code": "some_pictures_missing",
    "message": "Some slides have no picture. Upload your slides as a PDF to see all of them.",
}


@dataclass
class SlidesResult:
    slides: list[Slide]
    images: list[bytes | None]  # one per slide; None where we couldn't draw it
    sections: list[tuple[str, int, int]]  # (title, first slide number, last slide number)
    ai: bool
    warnings: list[dict]


@dataclass
class ScriptResult:
    words: int
    sections: list[tuple[str, str, list[str]]]  # (title, exact script text, key points)
    ai: bool
    warnings: list[dict]


async def _pictures(kind: str, data: bytes) -> list[bytes] | None:
    try:
        return await asyncio.to_thread(slide_images, kind, data)
    except DocumentError:
        return None


async def analyze_slides(data: bytes, filename: str, ask: Ask) -> SlidesResult:
    kind, slides = await asyncio.to_thread(read_slides, data, filename)
    pictures, sectioned = await asyncio.gather(_pictures(kind, data), section_slides(slides, ask))

    warnings = list(sectioned.warnings)
    if pictures is None:
        images: list[bytes | None] = [None] * len(slides)
        warnings.append(NO_PICTURES)
    else:
        images = [pictures[index] if index < len(pictures) else None for index in range(len(slides))]
        if any(image is None for image in images):
            warnings.append(SOME_PICTURES)
    return SlidesResult(slides, images, sectioned.sections, sectioned.ai, warnings)


async def analyze_script(data: bytes, filename: str, ask: Ask) -> ScriptResult:
    paragraphs = await asyncio.to_thread(read_script, data, filename)
    sectioned = await section_script(paragraphs, ask)
    words = sum(len(paragraph.split()) for paragraph in paragraphs)
    return ScriptResult(words, sectioned.sections, sectioned.ai, sectioned.warnings)