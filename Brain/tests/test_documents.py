"""Document sectioning: reading files, slide pictures, the AI's answer checked and repaired, the rule-based
split when the AI is down, and the routes. No real Gemini calls: the AI is a fake."""

import asyncio
import base64
import io
import shutil

import pytest
from docx import Document
from pptx import Presentation

from app import llm
from app.documents import sectioning
from app.documents.images import pdf_to_images, pptx_to_pdf
from app.documents.readers import DocumentError, read_script, read_slides
from app.documents.routes import get_section_ask
from app.documents.sectioning import (
    AI_DOWN,
    ScriptPlan,
    ScriptSection,
    SlidePlan,
    SlideSection,
    repair,
    section_script,
    section_slides,
)
from app.main import app
from tests.conftest import use_settings

KEY = {"X-Brain-Key": "test-api-key"}


# ---- Files made on the fly ----


def make_pptx(slides: list[tuple[str, str, str]], hidden: set[int] = frozenset()) -> bytes:
    """slides: (title, body, notes). Numbers in `hidden` (1-based) are hidden slides."""
    deck = Presentation()
    for number, (title, body, notes) in enumerate(slides, start=1):
        slide = deck.slides.add_slide(deck.slide_layouts[1] if body else deck.slide_layouts[5])
        slide.shapes.title.text = title
        if body:
            slide.placeholders[1].text = body
        if notes:
            slide.notes_slide.notes_text_frame.text = notes
        if number in hidden:
            slide._element.set("show", "0")
    out = io.BytesIO()
    deck.save(out)
    return out.getvalue()


def make_pdf(pages: list[str]) -> bytes:
    """A small PDF: one page per string, each line drawn as text."""
    objects = ["<< /Type /Catalog /Pages 2 0 R >>", None, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    kids = []
    for text in pages:
        lines = text.split("\n")
        stream = "BT /F1 24 Tf 72 720 Td " + " ".join(f"({line}) Tj 0 -32 Td" for line in lines) + " ET"
        objects.append(f"<< /Length {len(stream)} >>\nstream\n{stream}\nendstream")
        content = len(objects)
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Contents {content} 0 R "
            "/Resources << /Font << /F1 3 0 R >> >> >>"
        )
        kids.append(f"{len(objects)} 0 R")
    objects[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
    out = "%PDF-1.4\n"
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out.encode()))
        out += f"{number} 0 obj\n{body}\nendobj\n"
    xref = len(out.encode())
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n"
    out += "".join(f"{offset:010d} 00000 n \n" for offset in offsets)
    out += f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n"
    return out.encode()


def make_docx(paragraphs: list[str]) -> bytes:
    document = Document()
    for paragraph in paragraphs:
        document.add_paragraph(paragraph)
    out = io.BytesIO()
    document.save(out)
    return out.getvalue()


DECK = [
    ("Thesis defense", "KHAMEO team", ""),
    ("Introduction", "", ""),
    ("Background", "Students practice speaking alone", "Start with the story"),
    ("Problem", "No feedback when practicing", ""),
    ("Methods", "", ""),
    ("Data collection", "Recordings from 40 students", ""),
    ("Analysis", "Scoring four pillars", ""),
    ("Results", "", ""),
    ("Findings", "Scores improved by 18%", ""),
    ("Thank you", "", ""),
]

SCRIPT = [
    "Good morning po, panel. Today we present KHAMEO, a practice app for public speaking.",
    "Many students practice alone and never hear how they really sound. Wala silang feedback.",
    "We recorded forty students and scored each run on four pillars: content, delivery, language and impact.",
    "Our method uses live transcription in Taglish, so code-switching is expected, not penalized.",
    "After four weeks, average scores improved by eighteen percent.",
    "Thank you for listening. We welcome your questions.",
]


def run(coroutine):
    return asyncio.run(coroutine)


def fake_ask(answer):
    async def ask(prompt, shape):
        if isinstance(answer, Exception):
            raise answer
        return answer

    return ask


# ---- Readers ----


def test_pptx_titles_text_notes_and_hidden_slides():
    data = make_pptx([("One", "first body", "say hi"), ("Secret", "hidden", ""), ("Two", "", "")], hidden={2})
    kind, slides = read_slides(data, "deck.PPTX")
    assert kind == ".pptx"
    assert [(s.number, s.title) for s in slides] == [(1, "One"), (2, "Two")]
    assert slides[0].text == "first body" and slides[0].notes == "say hi"


def test_pdf_pages_use_their_first_line_as_title():
    _, slides = read_slides(make_pdf(["Introduction\nWhy we built it", "Results\nScores went up"]), "deck.pdf")
    assert [s.title for s in slides] == ["Introduction", "Results"]
    assert slides[1].text == "Scores went up"


def test_docx_and_txt_keep_paragraphs_exactly():
    assert read_script(make_docx(["First  one.", "", "Second one."]), "speech.docx") == ["First one.", "Second one."]
    text = "Line one\ncontinues here.\n\nSecond paragraph.\r\n\r\nThird."
    assert read_script(text.encode(), "speech.txt") == ["Line one continues here.", "Second paragraph.", "Third."]


@pytest.mark.parametrize(
    ("data", "name", "message"),
    [
        (b"hello", "speech.rtf", "Upload a"),
        (b"", "speech.txt", "empty"),
        (b"\n\n   \n", "speech.txt", "couldn't find any text"),
        (b"not a zip", "deck.pptx", "can't be opened"),
    ],
)
def test_unusable_files_say_why(data, name, message):
    reader = read_slides if name.endswith(".pptx") else read_script
    with pytest.raises(DocumentError, match=message):
        reader(data, name)


def test_too_many_slides():
    with pytest.raises(DocumentError, match="most we can use is 50"):
        read_slides(make_pdf([f"Slide {n}" for n in range(51)]), "deck.pdf")


# ---- Slide pictures ----


def test_pdf_pages_become_wide_jpegs():
    images = pdf_to_images(make_pdf(["One", "Two"]), width=800)
    assert len(images) == 2
    assert all(image[:2] == b"\xff\xd8" for image in images)  # JPEG


@pytest.mark.skipif(shutil.which("soffice") is None, reason="LibreOffice isn't installed here")
def test_pptx_is_drawn_through_libreoffice():
    pdf = pptx_to_pdf(make_pptx([("One", "body", ""), ("Hidden", "", ""), ("Two", "", "")], hidden={2}))
    assert len(pdf_to_images(pdf, width=400)) == 2  # hidden slides aren't drawn either


# ---- Repairing the AI's ranges ----


@pytest.mark.parametrize(
    ("ranges", "expected"),
    [
        ([(1, 3), (4, 10)], [(1, 3), (4, 10)]),
        ([(2, 3), (5, 7)], [(1, 4), (5, 10)]),  # gap at the start and between
        ([(1, 6), (4, 10)], [(1, 3), (4, 10)]),  # overlap
        ([(6, 10), (1, 5)], [(1, 5), (6, 10)]),  # out of order
        ([(1, 4), (0, 2), (99, 120)], [(1, 9), (10, 10)]),  # out of range is clamped
        ([(1, 10), (1, 10)], [(1, 10)]),  # duplicates
    ],
)
def test_repair(ranges, expected):
    assert repair(ranges, 10) == expected


# ---- Sectioning slides ----


def slides_of(deck):
    _, slides = read_slides(make_pptx(deck), "deck.pptx")
    return slides


def test_slides_use_the_ai_answer_and_repair_it():
    answer = SlidePlan(
        sections=[
            SlideSection(title="Panimula", first_slide=1, last_slide=4),
            SlideSection(title="Methods", first_slide=6, last_slide=7),  # slide 5 left out: repaired
            SlideSection(title="Results", first_slide=8, last_slide=12),  # past the end: repaired
        ]
    )
    result = run(section_slides(slides_of(DECK), fake_ask(answer)))
    assert result.ai and not result.warnings
    assert result.sections == [("Panimula", 1, 5), ("Methods", 6, 7), ("Results", 8, 10)]


@pytest.mark.parametrize("failure", [llm.LLMUnavailable("off"), llm.LLMBadAnswer("junk"), RuntimeError("boom")])
def test_slides_fall_back_to_divider_slides_when_the_ai_fails(failure):
    result = run(section_slides(slides_of(DECK), fake_ask(failure)))
    assert not result.ai and result.warnings == [AI_DOWN]
    # Title-only slides (Introduction, Methods, Results, Thank you) start sections.
    assert result.sections == [
        ("Thesis defense", 1, 1),
        ("Introduction", 2, 4),
        ("Methods", 5, 7),
        ("Results", 8, 9),
        ("Thank you", 10, 10),
    ]


def test_slow_ai_falls_back_instead_of_hanging(monkeypatch):
    monkeypatch.setattr(sectioning, "AI_TIMEOUT_S", 0.05)

    async def slow(prompt, shape):
        await asyncio.sleep(5)

    result = run(section_slides(slides_of(DECK), slow))
    assert not result.ai and result.warnings == [AI_DOWN]


def test_slides_without_text_are_split_evenly():
    _, slides = read_slides(make_pdf([""] * 9), "scan.pdf")
    result = run(section_slides(slides, fake_ask(llm.LLMUnavailable("not asked"))))
    assert [s[1:] for s in result.sections] == [(1, 3), (4, 6), (7, 9)]
    assert result.warnings[0]["code"] == "no_text"


def test_one_or_two_slides_need_no_ai():
    result = run(section_slides(slides_of(DECK[:2]), fake_ask(RuntimeError("not asked"))))
    assert result.sections == [("Thesis defense", 1, 2)] and not result.warnings


# ---- Sectioning a script ----


def test_script_sections_keep_the_exact_words_and_clean_the_points():
    answer = ScriptPlan(
        sections=[
            ScriptSection(title="Panimula", first_part=1, last_part=2, key_points=["  Good morning po ", "", "Why"]),
            ScriptSection(
                title="Method",
                first_part=3,
                last_part=4,
                key_points=["forty students, four pillars, " + "very " * 20 + "long", "a", "b", "c", "d"],
            ),
            ScriptSection(title="Results", first_part=5, last_part=6, key_points=[]),
        ]
    )
    result = run(section_script(SCRIPT, fake_ask(answer)))
    assert result.ai
    assert [s[1] for s in result.sections] == [
        "\n\n".join(SCRIPT[0:2]),
        "\n\n".join(SCRIPT[2:4]),
        "\n\n".join(SCRIPT[4:6]),
    ]
    first, second, third = (s[2] for s in result.sections)
    assert first == ["Good morning po", "Why"]
    assert len(second) == 4 and second[0].endswith("…") and len(second[0].split()) == 12
    assert third == ["After four weeks, average scores improved by eighteen percent", "Thank you for listening"]


def test_script_falls_back_when_the_ai_is_down_and_keeps_every_word():
    long_script = [" ".join(SCRIPT * 6)]  # one long paragraph: cut at sentences
    result = run(section_script(long_script, fake_ask(llm.LLMUnavailable("off"))))
    assert not result.ai and result.warnings == [AI_DOWN]
    assert len(result.sections) >= 2
    assert " ".join(s[1] for s in result.sections).split() == long_script[0].split()
    assert all(s[2] for s in result.sections)  # every section has key points to show


def test_script_headings_start_sections_when_the_ai_is_down():
    script = ["Introduction", *SCRIPT[:2], "Method", *SCRIPT[2:4], "Results", *SCRIPT[4:]]
    result = run(section_script(script, fake_ask(llm.LLMUnavailable("off"))))
    assert [s[0] for s in result.sections] == ["Introduction", "Method", "Results"]


# ---- Routes ----


@pytest.fixture
def ai_down():
    app.dependency_overrides[get_section_ask] = lambda: fake_ask(llm.LLMUnavailable("off"))
    yield
    app.dependency_overrides.pop(get_section_ask, None)


def test_laravel_route_needs_the_key(client, ai_down):
    files = {"file": ("deck.pdf", make_pdf(["One", "Two", "Three"]), "application/pdf")}
    assert client.post("/v1/documents/slides", files=files).status_code == 401


def test_laravel_route_returns_pictures_inline(client, ai_down):
    files = {"file": ("deck.pdf", make_pdf(["One", "Two", "Three"]), "application/pdf")}
    response = client.post("/v1/documents/slides", files=files, headers=KEY)
    assert response.status_code == 200
    body = response.json()
    assert body["ai"] is False and body["warnings"][0]["code"] == "ai_unavailable"
    assert base64.b64decode(body["slides"][0]["image_base64"])[:2] == b"\xff\xd8"
    assert body["sections"][0]["first_slide"] == 1


def test_dev_route_saves_and_serves_pictures(client, ai_down, tmp_path):
    use_settings(dev_files_dir=str(tmp_path))
    files = {"file": ("deck.pdf", make_pdf(["One", "Two", "Three"]), "application/pdf")}
    body = client.post("/v1/dev/documents/slides", files=files).json()
    url = body["slides"][2]["image_url"]
    picture = client.get(url.replace("http://testserver", ""))
    assert picture.status_code == 200 and picture.headers["content-type"] == "image/jpeg"
    assert client.get("/v1/dev/files/../../etc/passwd").status_code == 404


def test_script_route_and_unusable_files(client, ai_down):
    files = {"file": ("speech.txt", "\n\n".join(SCRIPT).encode(), "text/plain")}
    body = client.post("/v1/documents/script", files=files, headers=KEY).json()
    assert body["words"] == sum(len(p.split()) for p in SCRIPT)
    assert "\n\n".join(s["script"] for s in body["sections"]) == "\n\n".join(SCRIPT)

    bad = client.post("/v1/documents/script", files={"file": ("x.rtf", b"hi", "text/rtf")}, headers=KEY)
    assert bad.status_code == 422 and bad.json()["errors"]["file"][0].startswith("Upload a")


def test_dev_routes_are_hidden_in_production(client):
    use_settings(environment="production", allowed_origins=["https://khameo.app"])
    files = {"file": ("speech.txt", b"Hello there.", "text/plain")}
    assert client.post("/v1/dev/documents/script", files=files).status_code == 404
    assert client.get("/v1/dev/documents").status_code == 404