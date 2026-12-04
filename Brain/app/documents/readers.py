"""Reads uploaded files into plain text the sectioning can work with. No AI here.

Slides (.pptx, .pdf) → one Slide per slide or page: its title, its text, and its speaker notes.
Scripts (.docx, .txt, .md, .pdf) → the script's paragraphs, exactly as written.
Anything we can't use raises DocumentError, which the route answers as 422 with a message for the person.
"""

import io
import re
import zipfile
from dataclasses import dataclass

from docx import Document
from pptx import Presentation
from pptx.exc import PackageNotFoundError
from pypdf import PdfReader
from pypdf.errors import PdfReadError

MAX_BYTES = 25 * 1024 * 1024
MAX_SLIDES = 50
MAX_SCRIPT_WORDS = 20_000
TITLE_WORDS = 12  # a PDF page's first line counts as its title only if it's this short

SLIDE_TYPES = {".pptx", ".pdf"}
SCRIPT_TYPES = {".docx", ".txt", ".md", ".pdf"}


class DocumentError(Exception):
    """The file can't be used. `message` is shown to the person as it is."""

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


@dataclass
class Slide:
    number: int
    title: str
    text: str
    notes: str

    @property
    def words(self) -> int:
        return len(self.text.split())


def extension(filename: str) -> str:
    match = re.search(r"\.[A-Za-z0-9]+$", filename or "")
    return match.group(0).lower() if match else ""


def check_upload(data: bytes, filename: str, allowed: set[str]) -> str:
    """The file's type (".pptx", …) if it's allowed and not too big."""
    kind = extension(filename)
    if kind not in allowed:
        names = ", ".join(sorted(allowed))
        raise DocumentError(f"Upload a {names} file.")
    if not data:
        raise DocumentError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise DocumentError("The file is larger than 25 MB.")
    return kind


def clean(text: str) -> str:
    """One space between words, no blank ends. Keeps the words themselves unchanged."""
    return re.sub(r"[ \t ]+", " ", text or "").strip()


# ---- Slides ------------------------------------------------------------------------------


def read_slides(data: bytes, filename: str) -> tuple[str, list[Slide]]:
    """(".pptx" or ".pdf", the slides)."""
    kind = check_upload(data, filename, SLIDE_TYPES)
    slides = _pptx_slides(data) if kind == ".pptx" else _pdf_slides(data)
    if not slides:
        raise DocumentError("We couldn't find any slides in this file.")
    if len(slides) > MAX_SLIDES:
        raise DocumentError(f"This file has {len(slides)} slides. The most we can use is {MAX_SLIDES}.")
    return kind, slides


def _pptx_slides(data: bytes) -> list[Slide]:
    try:
        deck = Presentation(io.BytesIO(data))
    except (PackageNotFoundError, zipfile.BadZipFile, KeyError, ValueError) as error:
        raise DocumentError("This PowerPoint file can't be opened. Save it again, or upload it as a PDF.") from error

    slides = []
    # Hidden slides are skipped, like in a slideshow (and like the slide pictures).
    shown = [slide for slide in deck.slides if slide._element.get("show") != "0"]
    for number, slide in enumerate(shown, start=1):
        title_shape = slide.shapes.title
        title = clean(title_shape.text_frame.text) if title_shape is not None and title_shape.has_text_frame else ""
        lines = []
        for shape in slide.shapes:
            if title_shape is not None and shape.shape_id == title_shape.shape_id:
                continue
            lines.extend(_shape_lines(shape))
        notes = ""
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame is not None:
            notes = clean(slide.notes_slide.notes_text_frame.text)
        if not title and lines:
            title = lines.pop(0) if len(lines[0].split()) <= TITLE_WORDS else ""
        slides.append(Slide(number=number, title=title, text="\n".join(lines), notes=notes))
    return slides


def _shape_lines(shape) -> list[str]:
    """Text of a shape, a table, or a group of shapes, one line per paragraph or cell."""
    lines = []
    if getattr(shape, "has_text_frame", False) and shape.has_text_frame:
        lines.extend(clean(paragraph.text) for paragraph in shape.text_frame.paragraphs)
    if getattr(shape, "has_table", False) and shape.has_table:
        for row in shape.table.rows:
            lines.append(" | ".join(clean(cell.text) for cell in row.cells))
    if hasattr(shape, "shapes"):  # a group
        for inner in shape.shapes:
            lines.extend(_shape_lines(inner))
    return [line for line in lines if line]


def _open_pdf(data: bytes) -> PdfReader:
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            raise DocumentError("This PDF is password-protected. Remove the password, then upload it again.")
        return reader
    except PdfReadError as error:
        raise DocumentError("This PDF can't be opened. Export it again, then upload it.") from error


def _pdf_slides(data: bytes) -> list[Slide]:
    reader = _open_pdf(data)
    slides = []
    for number, page in enumerate(reader.pages, start=1):
        lines = [clean(line) for line in (page.extract_text() or "").splitlines()]
        lines = [line for line in lines if line]
        title = lines.pop(0) if lines and len(lines[0].split()) <= TITLE_WORDS else ""
        slides.append(Slide(number=number, title=title, text="\n".join(lines), notes=""))
    return slides


# ---- Scripts -----------------------------------------------------------------------------


def read_script(data: bytes, filename: str) -> list[str]:
    """The script's paragraphs, in order, each exactly as written (only extra spaces removed)."""
    kind = check_upload(data, filename, SCRIPT_TYPES)
    if kind == ".docx":
        paragraphs = _docx_paragraphs(data)
    elif kind == ".pdf":
        paragraphs = _split_paragraphs("\n".join(page.extract_text() or "" for page in _open_pdf(data).pages))
    else:
        paragraphs = _split_paragraphs(_decode(data))

    paragraphs = [paragraph for paragraph in paragraphs if paragraph]
    words = sum(len(paragraph.split()) for paragraph in paragraphs)
    if not words:
        raise DocumentError("We couldn't find any text in this file. If it's a scanned PDF, upload the Word file.")
    if words > MAX_SCRIPT_WORDS:
        raise DocumentError(f"This script has {words:,} words. The most we can use is {MAX_SCRIPT_WORDS:,}.")
    return paragraphs


def _docx_paragraphs(data: bytes) -> list[str]:
    try:
        document = Document(io.BytesIO(data))
    except (PackageNotFoundError, zipfile.BadZipFile, KeyError, ValueError) as error:
        raise DocumentError("This Word file can't be opened. Save it again, then upload it.") from error
    return [clean(paragraph.text) for paragraph in document.paragraphs]


def _decode(data: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-16", "cp1252"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise DocumentError("We couldn't read the text in this file. Save it as UTF-8 text, then upload it.")


def _split_paragraphs(text: str) -> list[str]:
    """Paragraphs are separated by a blank line; single line breaks inside one are joined with a space."""
    blocks = re.split(r"\n\s*\n", text.replace("\r\n", "\n").replace("\r", "\n"))
    return [clean(" ".join(block.splitlines())) for block in blocks]