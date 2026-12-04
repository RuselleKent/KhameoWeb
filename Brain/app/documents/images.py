"""Turns slides into pictures for the presentation screen.

PDF pages are drawn with PDFium (the PDF engine in Chrome), so they look exactly like the file.
PowerPoint files are first converted to PDF with LibreOffice (installed in the Brain's Docker image).
Everything happens in a temporary folder that is deleted afterwards; nothing is kept.
"""

import io
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path

import pypdfium2 as pdfium

from app.documents.readers import DocumentError

WIDTH = 1600  # pixels: sharp on a full-screen presentation
JPEG_QUALITY = 82
CONVERT_TIMEOUT_S = 90
# LibreOffice is heavy: at most two conversions at a time, the rest wait their turn.
_converting = threading.Semaphore(2)

MAC_SOFFICE = "/Applications/LibreOffice.app/Contents/MacOS/soffice"  # brew install --cask libreoffice


def soffice_path() -> str | None:
    if shutil.which("soffice") or shutil.which("libreoffice"):
        return shutil.which("soffice") or shutil.which("libreoffice")
    return MAC_SOFFICE if Path(MAC_SOFFICE).exists() else None


def pptx_to_pdf(data: bytes) -> bytes:
    """A PowerPoint file as a PDF, converted by LibreOffice."""
    soffice = soffice_path()
    if soffice is None:
        raise DocumentError("Slide pictures aren't available right now. Upload your slides as a PDF instead.")
    with tempfile.TemporaryDirectory(prefix="khameo-slides-") as folder:
        source = Path(folder) / "slides.pptx"
        source.write_bytes(data)
        with _converting:
            try:
                subprocess.run(
                    [
                        soffice,
                        f"-env:UserInstallation=file://{folder}/profile",  # its own profile: safe to run in parallel
                        "--headless",
                        "--convert-to",
                        "pdf",
                        "--outdir",
                        folder,
                        str(source),
                    ],
                    check=True,
                    capture_output=True,
                    timeout=CONVERT_TIMEOUT_S,
                )
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
                raise DocumentError("We couldn't draw these slides. Upload them as a PDF instead.") from error
        result = Path(folder) / "slides.pdf"
        if not result.exists():
            raise DocumentError("We couldn't draw these slides. Upload them as a PDF instead.")
        return result.read_bytes()


def pdf_to_images(pdf: bytes, width: int = WIDTH) -> list[bytes]:
    """One JPEG per page, `width` pixels wide."""
    try:
        document = pdfium.PdfDocument(pdf)
    except pdfium.PdfiumError as error:
        raise DocumentError("We couldn't draw these slides. Export the PDF again, then upload it.") from error
    images = []
    try:
        for page in document:
            page_width = page.get_width() or 1
            bitmap = page.render(scale=width / page_width)
            picture = bitmap.to_pil().convert("RGB")
            out = io.BytesIO()
            picture.save(out, format="JPEG", quality=JPEG_QUALITY, optimize=True)
            images.append(out.getvalue())
            page.close()
    finally:
        document.close()
    return images


def slide_images(kind: str, data: bytes) -> list[bytes]:
    """Pictures of every slide of a ".pptx" or ".pdf" file."""
    return pdf_to_images(pptx_to_pdf(data) if kind == ".pptx" else data)