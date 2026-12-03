"""Test setup: fixed settings (never your .env) and no real Gemini calls."""

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app

TEST_SETTINGS = {
    "environment": "local",
    "gemini_api_key": "",
    "brain_api_key": "test-api-key",
    "ticket_secret": "test-ticket-secret",
}


def use_settings(**changes) -> Settings:
    settings = Settings(_env_file=None, **{**TEST_SETTINGS, **changes})
    app.dependency_overrides[get_settings] = lambda: settings
    return settings


@pytest.fixture
def client():
    use_settings()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()