"""Splits slides or a script into the sections the presenter moves through.

The AI only ever answers with numbers (which slides or which parts of the script go together), a short title,
and, for scripts, the key points. The script's words are cut out of the person's own text by those numbers,
so the AI can't change a single word. Every answer is checked and repaired; if the AI is off, slow or keeps
failing, a rule-based split is used instead and a warning says so. Sectioning never fails because of the AI.
"""

import asyncio
import logging
import re
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field

from pydantic import BaseModel, Field

from app import llm
from app.documents.readers import Slide

logger = logging.getLogger("brain.documents")

AI_TIMEOUT_S = 30  # after this the rule-based split is used, so the upload never hangs
MAX_SECTIONS = 8
POINT_WORDS = 12  # a key point longer than this is cut
FALLBACK_POINT_WORDS = 8
CUE_WORDS = 10  # a sentence this short is a cue as it is
MAX_POINTS = 4
WORDS_PER_SECTION = 180  # about a minute of speaking
SPLIT_SENTENCES_UNDER = 4  # a script with fewer paragraphs than this is cut at sentences instead
SENTENCES_PER_PART = 3

Ask = Callable[[str, type[BaseModel]], Awaitable[BaseModel]]

AI_DOWN = {
    "code": "ai_unavailable",
    "message": "The AI couldn’t split this file right now, so we split it for you. "
    "Check the sections and adjust them before you start.",
}
NO_TEXT = {
    "code": "no_text",
    "message": "We couldn’t read any text on these slides, so we split them evenly. "
    "Rename the sections and check where each one starts.",
}


async def default_ask(prompt: str, shape: type[BaseModel]) -> BaseModel:
    return await llm.ask_json(prompt, shape, temperature=0.2)


@dataclass
class Result:
    sections: list = field(default_factory=list)
    ai: bool = False
    warnings: list[dict] = field(default_factory=list)


def target_sections(count: float, per: float) -> int:
    return max(1, min(MAX_SECTIONS, round(count / per)))


def repair(ranges: list[tuple[int, int]], total: int) -> list[tuple[int, int]] | None:
    """Ranges that cover 1…total once, in order, with no gaps. Keeps each range's start; None if hopeless.

    The AI's starts are trusted (that's where it saw a new topic begin); its ends are recomputed so that
    gaps and overlaps disappear.
    """
    starts = sorted({min(max(1, start), total) for start, _ in ranges})
    if not starts:
        return None
    starts[0] = 1
    starts = sorted(set(starts))
    if len(starts) > MAX_SECTIONS * 2:
        return None
    return [(start, (starts[index + 1] - 1) if index + 1 < len(starts) else total) for index, start in enumerate(starts)]


def _pick_titles(repaired: list[tuple[int, int]], answers: list[tuple[int, str]]) -> list[str]:
    """The AI's title for each repaired range: the answer that started there, or the closest one before it."""
    titles = []
    for start, _ in repaired:
        before = [title for answer_start, title in answers if answer_start <= start and title.strip()]
        titles.append(before[-1].strip() if before else "")
    return titles


def short(text: str, words: int) -> str:
    parts = text.split()
    return " ".join(parts[:words]) + ("…" if len(parts) > words else "")


# ---- Slides ------------------------------------------------------------------------------


class SlideSection(BaseModel):
    title: str = Field(description="A short section title, 2 to 6 words, in the same language as the slides.")
    first_slide: int = Field(description="Number of the section's first slide.")
    last_slide: int = Field(description="Number of the section's last slide.")


class SlidePlan(BaseModel):
    sections: list[SlideSection]


def slides_prompt(slides: list[Slide]) -> str:
    lines = []
    for slide in slides:
        lines.append(f"Slide {slide.number}: {slide.title or '(no title)'}")
        if slide.text:
            lines.append(f"  Text: {short(slide.text.replace(chr(10), ' / '), 60)}")
        if slide.notes:
            lines.append(f"  Speaker notes: {short(slide.notes, 40)}")
    target = target_sections(len(slides), 3)
    return (
        f"A student will present these {len(slides)} slides. Group them into about {target} sections "
        "(between 2 and 8) that a presenter moves through, such as an introduction, the problem, the method, "
        "the results and a conclusion. Every slide belongs to exactly one section, sections follow the slide "
        "order and don't overlap. A title-only slide usually starts a new section. Give each section a short "
        "title in the same language as the slides.\n\n" + "\n".join(lines)
    )


def fallback_slides(slides: list[Slide]) -> list[tuple[str, int, int]]:
    """Splits at "divider" slides (a title and at most two other words); if there aren't a sensible number of them, into even groups."""
    total = len(slides)
    dividers = [slide.number for slide in slides[1:] if slide.title and slide.words <= 2]
    starts = [1, *dividers]
    if not 2 <= len(starts) <= MAX_SECTIONS + 2:
        count = target_sections(total, 3) if total > 2 else 1
        size = total / count
        starts = sorted({1 + round(index * size) for index in range(count)})
    ranges = repair([(start, start) for start in starts], total) or [(1, total)]
    sections = []
    for first, last in ranges:
        title = slides[first - 1].title
        sections.append((title or (f"Slide {first}" if first == last else f"Slides {first}–{last}"), first, last))
    return sections


async def section_slides(slides: list[Slide], ask: Ask = default_ask) -> Result:
    """Sections as (title, first slide number, last slide number)."""
    total = len(slides)
    if total <= 2:
        return Result(sections=[(slides[0].title or "Your slides", 1, total)])
    if not any(slide.title or slide.text or slide.notes for slide in slides):
        return Result(sections=fallback_slides(slides), warnings=[NO_TEXT])

    try:
        plan = await asyncio.wait_for(ask(slides_prompt(slides), SlidePlan), AI_TIMEOUT_S)
        answers = [(section.first_slide, section.title) for section in plan.sections]
        ranges = repair([(section.first_slide, section.last_slide) for section in plan.sections], total)
        if ranges is None:
            raise llm.LLMBadAnswer("The slide sections couldn't be repaired.")
    except Exception as error:  # off, slow, failing or a bad answer: the rules take over
        logger.warning("Slide sectioning fell back to rules: %s", error)
        return Result(sections=fallback_slides(slides), warnings=[AI_DOWN])

    titles = _pick_titles(ranges, answers)
    sections = []
    for (first, last), title in zip(ranges, titles):
        sections.append((title or slides[first - 1].title or f"Slides {first}–{last}", first, last))
    return Result(sections=sections, ai=True)


# ---- Scripts -----------------------------------------------------------------------------


@dataclass
class Part:
    """A piece of the script the AI can point at: a paragraph, or a few sentences of a long one."""

    text: str
    starts_paragraph: bool

    @property
    def words(self) -> int:
        return len(self.text.split())


def script_parts(paragraphs: list[str]) -> list[Part]:
    words = sum(len(paragraph.split()) for paragraph in paragraphs)
    if len(paragraphs) >= SPLIT_SENTENCES_UNDER or words <= WORDS_PER_SECTION:
        return [Part(paragraph, True) for paragraph in paragraphs]
    parts = []
    for paragraph in paragraphs:
        sentences = re.split(r"(?<=[.!?…])\s+(?=\S)", paragraph)
        for index in range(0, len(sentences), SENTENCES_PER_PART):
            parts.append(Part(" ".join(sentences[index : index + SENTENCES_PER_PART]), index == 0))
    return parts


def join_parts(parts: list[Part]) -> str:
    """The script text of some parts: paragraphs separated by a blank line, sentences by a space."""
    text = ""
    for index, part in enumerate(parts):
        if index:
            text += "\n\n" if part.starts_paragraph else " "
        text += part.text
    return text


class ScriptSection(BaseModel):
    title: str = Field(description="A short section title, 2 to 6 words, in the same language as the script.")
    first_part: int = Field(description="Number of the section's first part.")
    last_part: int = Field(description="Number of the section's last part.")
    key_points: list[str] = Field(
        description="2 to 4 short cues, 3 to 8 words each, that remind the speaker what to say in this section, "
        "in order. Use the script's own words where possible."
    )


class ScriptPlan(BaseModel):
    sections: list[ScriptSection]


def script_prompt(parts: list[Part]) -> str:
    words = sum(part.words for part in parts)
    target = target_sections(words, WORDS_PER_SECTION)
    numbered = "\n\n".join(f"[{index}] {part.text}" for index, part in enumerate(parts, start=1))
    return (
        f"A student memorized this speech ({words} words). It is split into {len(parts)} numbered parts. "
        f"Group consecutive parts into about {target} sections (between 1 and 8) where the topic changes. "
        "Every part belongs to exactly one section, in order, with no overlaps. Don't rewrite or summarize the "
        "script. For each section give a short title and 2 to 4 key points: short cues, in order, that will be "
        "shown on screen to remind the speaker what comes next. Write the titles and key points in the same "
        "language as the script (English, Filipino or Taglish).\n\n" + numbered
    )


# Words a cue shouldn't end on ("…the end of the" reads broken). English and Filipino.
DANGLING = {
    "a", "an", "the", "of", "to", "and", "or", "but", "for", "in", "on", "at", "by", "with", "from", "as",
    "that", "this", "is", "are", "was", "i", "we", "you", "my", "our",
    "ang", "ng", "sa", "na", "at", "ay", "mga", "si", "ni", "kay", "para", "kung", "pero",
}


def cue(sentence: str) -> str:
    """A key point made from a sentence without the AI: short, whole words, no "…" and no cut-off clause.

    Short sentences stay whole. Longer ones end at their first natural break (a bracket, dash, colon, semicolon
    or comma) if that leaves 3 to 10 words; otherwise after about 8 words, never on a word like "the" or "ng".
    """
    words = sentence.split()
    if len(words) <= CUE_WORDS:
        return sentence.strip().rstrip(".,;:!?…").strip()
    match = re.search(r"\s*(\(|\s[-–—]\s|[,;:])", sentence)
    if match:
        before = sentence[: match.start()].split()
        if 3 <= len(before) <= CUE_WORDS:
            return " ".join(before).rstrip(".,;:!?…")
    kept = words[:FALLBACK_POINT_WORDS]
    while len(kept) > 3 and kept[-1].lower().strip(".,;:!?…()\"'") in DANGLING:
        kept.pop()
    return " ".join(kept).rstrip(".,;:!?…(")


def fallback_points(parts: list[Part]) -> list[str]:
    """A cue from the first sentence of the section's first few parts (headings are titles, not points)."""
    points = []
    for part in [part for part in parts if not is_heading(part)][:3] or parts[:1]:
        sentence = re.split(r"(?<=[.!?…])\s+", part.text, maxsplit=1)[0]
        points.append(cue(sentence))
    return points


def is_heading(part: Part) -> bool:
    return part.starts_paragraph and 0 < part.words <= 8 and not re.search(r"[.!?…,;:]$", part.text)


def fallback_script(parts: list[Part]) -> list[tuple[str, list[Part]]]:
    """Splits at headings; without a sensible number of them, into sections of about equal length."""
    total = len(parts)
    headings = [index for index, part in enumerate(parts, start=1) if is_heading(part) and index < total]
    starts = sorted({1, *headings})
    if not 2 <= len(starts) <= MAX_SECTIONS + 2:
        count = target_sections(sum(part.words for part in parts), WORDS_PER_SECTION)
        goal = sum(part.words for part in parts) / count
        starts, running = [1], 0
        for index, part in enumerate(parts, start=1):
            if running >= goal * len(starts) and len(starts) < count:
                starts.append(index)
            running += part.words
    ranges = repair([(start, start) for start in starts], total) or [(1, total)]
    sections = []
    for number, (first, last) in enumerate(ranges, start=1):
        chunk = parts[first - 1 : last]
        title = chunk[0].text if is_heading(chunk[0]) else f"Part {number}"
        sections.append((title, chunk))
    return sections


def clean_points(points: list[str]) -> list[str]:
    cleaned = [short(" ".join(point.split()), POINT_WORDS) for point in points if point and point.strip()]
    return cleaned[:MAX_POINTS]


async def section_script(paragraphs: list[str], ask: Ask = default_ask) -> Result:
    """Sections as (title, the section's exact script text, key points)."""
    parts = script_parts(paragraphs)
    total = len(parts)

    def done(chosen: list[tuple[str, list[Part], list[str]]], ai: bool, warnings: list[dict]) -> Result:
        sections = [(title, join_parts(chunk), points or fallback_points(chunk)) for title, chunk, points in chosen]
        return Result(sections=sections, ai=ai, warnings=warnings)

    try:
        plan = await asyncio.wait_for(ask(script_prompt(parts), ScriptPlan), AI_TIMEOUT_S)
        ranges = repair([(section.first_part, section.last_part) for section in plan.sections], total)
        if ranges is None:
            raise llm.LLMBadAnswer("The script sections couldn't be repaired.")
    except Exception as error:  # off, slow, failing or a bad answer: the rules take over
        logger.warning("Script sectioning fell back to rules: %s", error)
        chosen = [(title, chunk, []) for title, chunk in fallback_script(parts)]
        return done(chosen, False, [AI_DOWN])

    by_start = {section.first_part: section for section in plan.sections}
    titles = _pick_titles(ranges, [(section.first_part, section.title) for section in plan.sections])
    chosen = []
    for number, ((first, last), title) in enumerate(zip(ranges, titles), start=1):
        answer = by_start.get(first)
        points = clean_points(answer.key_points) if answer else []
        chosen.append((title or f"Part {number}", parts[first - 1 : last], points))
    return done(chosen, True, [])