"""Practice questions: the AI writes questions an audience would ask about the person's topic, each with a hint.

    POST /v1/questions        Laravel (X-Brain-Key)
    POST /v1/dev/questions    local only, no key (for the frontend before Laravel exists)

The AI's only references are the topic, the description and the audiences the person gave. Questions already in
the person's list are sent as `avoid`, so new ones don't repeat them. The Brain keeps no count: how many AI
questions a setup may still generate (10 in all) is kept by Laravel. If the AI is off, slow or failing, the
route answers 503 and the person adds their own questions; nothing is used up.
"""

import asyncio
import logging
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app import llm
from app.auth import require_api_key
from app.config import Settings, get_settings

logger = logging.getLogger("brain.questions")

AI_TIMEOUT_S = 30
MAX_PER_REQUEST = 10
QUESTION_WORDS = 35  # a longer question is dropped (it reads like a paragraph)
HINT_WORDS = 25

router = APIRouter()


class QuestionRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=3000)
    audiences: list[str] = Field(default_factory=list, max_length=20)
    count: int = Field(default=3, ge=1, le=MAX_PER_REQUEST)
    avoid: list[str] = Field(default_factory=list, max_length=200, description="Questions already in the list.")


class Question(BaseModel):
    text: str = Field(description="One question, at most 30 words, ending with a question mark.")
    hint: str = Field(
        description="One short sentence (at most 20 words) on how to approach the answer. Not the answer itself."
    )


class QuestionSet(BaseModel):
    questions: list[Question]


def questions_prompt(request: QuestionRequest) -> str:
    audiences = ", ".join(name for name in request.audiences if name.strip()) or "a general audience"
    lines = [
        f"A student will practice answering questions from {audiences}.",
        f"Topic: {request.topic.strip()}",
    ]
    if request.description.strip():
        lines.append(f"What the student shared about it:\n{request.description.strip()}")
    if request.avoid:
        listed = "\n".join(f"- {text}" for text in request.avoid[:50])
        lines.append(f"Questions already on the student's list (don't repeat or reword these):\n{listed}")
    lines.append(
        f"Write {request.count} different questions that this audience would really ask about this topic. "
        "Base them only on the topic and what the student shared; don't assume facts they didn't give. "
        "Mix kinds: ones that check understanding, ones that challenge a choice or a limitation, and ones about "
        "use or impact. Keep each question at most 30 words. For each, add a hint: one short sentence on how to "
        "approach the answer, never the answer itself. Write in the same language as the topic and description "
        "(English, Filipino or Taglish)."
    )
    return "\n\n".join(lines)


def _key(text: str) -> str:
    """For spotting repeats: lowercase letters and digits only."""
    return re.sub(r"[^a-z0-9]+", "", text.lower())


def clean_questions(answer: QuestionSet, request: QuestionRequest) -> list[dict]:
    """At most `count` new questions, each ending with "?", no repeats of each other or of `avoid`."""
    seen = {_key(text) for text in request.avoid}
    questions = []
    for item in answer.questions:
        text = " ".join(item.text.split())
        if not text or len(text.split()) > QUESTION_WORDS or _key(text) in seen:
            continue
        if not text.endswith("?"):
            text = text.rstrip(".!") + "?"
        hint = " ".join(item.hint.split())
        if len(hint.split()) > HINT_WORDS:
            hint = " ".join(hint.split()[:HINT_WORDS]).rstrip(",;:") + "."
        seen.add(_key(text))
        questions.append({"text": text, "hint": hint})
        if len(questions) == request.count:
            break
    return questions


async def write_questions(request: QuestionRequest) -> list[dict]:
    try:
        answer = await asyncio.wait_for(
            llm.ask_json(questions_prompt(request), QuestionSet, temperature=0.7), AI_TIMEOUT_S
        )
    except TimeoutError as error:
        raise llm.LLMUnavailable("Gemini took too long to write questions.") from error
    questions = clean_questions(answer, request)
    if not questions:
        raise llm.LLMBadAnswer("Gemini wrote no usable questions.")
    return questions


def get_question_writer():
    """Which AI writes the questions. Tests swap it for a fake."""
    return write_questions


def local_only(settings: Settings = Depends(get_settings)) -> None:
    if not settings.is_local:
        raise HTTPException(status_code=404, detail="Not found.")


@router.post("/v1/questions", dependencies=[Depends(require_api_key)])
async def questions(request: QuestionRequest, write=Depends(get_question_writer)) -> dict:
    return {"questions": await write(request)}


@router.post("/v1/dev/questions", dependencies=[Depends(local_only)])
async def dev_questions(request: QuestionRequest, write=Depends(get_question_writer)) -> dict:
    return {"questions": await write(request)}