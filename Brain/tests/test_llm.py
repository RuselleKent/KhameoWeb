import asyncio

import pytest
from google.genai import errors
from pydantic import BaseModel

from app import llm


class Answer(BaseModel):
    reply: str


class FakeModels:
    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.calls = 0

    async def generate_content(self, **_):
        self.calls += 1
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome


class FakeResponse:
    def __init__(self, text):
        self.text = text
        self.parsed = None


def fake_client(monkeypatch, outcomes):
    models = FakeModels(outcomes)
    client = type("Client", (), {"aio": type("Aio", (), {"models": models})()})()
    monkeypatch.setattr(llm, "get_client", lambda: client)
    monkeypatch.setattr(asyncio, "sleep", _no_wait)
    return models


async def _no_wait(_):
    return None


def busy():
    return errors.APIError(503, {"error": {"message": "busy", "status": "UNAVAILABLE"}})


def test_busy_gemini_is_retried(monkeypatch):
    models = fake_client(monkeypatch, [busy(), busy(), FakeResponse('{"reply": "Hi po!"}')])
    answer = asyncio.run(llm.ask_json("hello", Answer))
    assert answer.reply == "Hi po!"
    assert models.calls == 3


def test_gives_up_after_four_tries(monkeypatch):
    fake_client(monkeypatch, [busy(), busy(), busy(), busy()])
    with pytest.raises(llm.LLMUnavailable):
        asyncio.run(llm.ask_json("hello", Answer))


def test_bad_request_is_not_retried(monkeypatch):
    models = fake_client(monkeypatch, [errors.APIError(400, {"error": {"message": "bad", "status": "INVALID"}})])
    with pytest.raises(llm.LLMUnavailable):
        asyncio.run(llm.ask_json("hello", Answer))
    assert models.calls == 1


def test_wrong_shape_is_reported(monkeypatch):
    fake_client(monkeypatch, [FakeResponse('{"something": "else"}')])
    with pytest.raises(llm.LLMBadAnswer):
        asyncio.run(llm.ask_json("hello", Answer))