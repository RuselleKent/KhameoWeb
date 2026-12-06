"""Practice questions: the prompt uses only what the person gave, answers are cleaned, and an AI that is off or
slow gives a clear error instead of hanging. No real Gemini calls."""

import asyncio

import pytest

from app import llm, questions
from app.main import app
from app.questions import Question, QuestionRequest, QuestionSet, clean_questions, get_question_writer
from tests.conftest import use_settings

KEY = {"X-Brain-Key": "test-api-key"}
BODY = {
    "topic": "KHAMEO thesis defense",
    "description": "An app where students practice speaking and get AI feedback in Taglish.",
    "audiences": ["Thesis panel"],
    "count": 2,
    "avoid": ["Why did you choose audio only?"],
}


def test_prompt_uses_the_topic_description_audiences_and_avoid_list():
    prompt = questions.questions_prompt(QuestionRequest(**BODY))
    assert "KHAMEO thesis defense" in prompt and "practice speaking" in prompt
    assert "Thesis panel" in prompt and "Why did you choose audio only?" in prompt
    assert "Write 2 different questions" in prompt


def test_answers_are_cleaned():
    answer = QuestionSet(
        questions=[
            Question(text="  Why did you choose   audio only? ", hint="Repeat of the list."),
            Question(text="How do you handle Taglish", hint="Explain the transcription languages."),
            Question(text="How do you handle Taglish?", hint="A repeat of the one before."),
            Question(text="word " * 40, hint="Too long."),
            Question(text="What would you change next?", hint="word " * 30),
        ]
    )
    cleaned = clean_questions(answer, QuestionRequest(**{**BODY, "count": 5}))
    assert [q["text"] for q in cleaned] == ["How do you handle Taglish?", "What would you change next?"]
    assert len(cleaned[1]["hint"].split()) == 25


def test_count_is_respected():
    answer = QuestionSet(questions=[Question(text=f"Question {n}?", hint="h") for n in range(5)])
    assert len(clean_questions(answer, QuestionRequest(**BODY))) == 2


def test_ai_off_answers_503_and_bad_input_422(client):
    # The real writer with no GEMINI_API_KEY in the test settings.
    response = client.post("/v1/questions", json=BODY, headers=KEY)
    assert response.status_code == 503
    assert client.post("/v1/questions", json={**BODY, "topic": ""}, headers=KEY).status_code == 422
    assert client.post("/v1/questions", json={**BODY, "count": 11}, headers=KEY).status_code == 422


def test_slow_ai_answers_503_instead_of_hanging(monkeypatch):
    monkeypatch.setattr(questions, "AI_TIMEOUT_S", 0.05)

    async def slow(*args, **kwargs):
        await asyncio.sleep(5)

    monkeypatch.setattr(llm, "ask_json", slow)
    with pytest.raises(llm.LLMUnavailable):
        asyncio.run(questions.write_questions(QuestionRequest(**BODY)))


def test_routes(client):
    async def fake(request):
        return [{"text": f"Fake question {n}?", "hint": "Start with your main point."} for n in range(request.count)]

    app.dependency_overrides[get_question_writer] = lambda: fake
    assert client.post("/v1/questions", json=BODY).status_code == 401
    body = client.post("/v1/questions", json=BODY, headers=KEY).json()
    assert len(body["questions"]) == 2 and body["questions"][0]["hint"]
    assert client.post("/v1/dev/questions", json=BODY).status_code == 200

    use_settings(environment="production", allowed_origins=["https://khameo.app"])
    assert client.post("/v1/dev/questions", json=BODY).status_code == 404