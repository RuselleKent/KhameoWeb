from app.config import Settings
from tests.conftest import use_settings


def test_health_shows_gemini_off_without_a_key(client):
    body = client.get("/health").json()
    assert body["status"] == "ok"
    assert body["gemini"] == "off"
    assert body["models"]["live"] == "gemini-3.5-transcribe-live"


def test_ping_needs_the_api_key(client):
    assert client.get("/v1/ping").status_code == 401
    assert client.get("/v1/ping", headers={"X-Brain-Key": "wrong"}).status_code == 401
    assert client.get("/v1/ping", headers={"X-Brain-Key": "test-api-key"}).json() == {"status": "ok"}


def test_ping_is_open_locally_when_no_key_is_set(client):
    use_settings(brain_api_key="")
    assert client.get("/v1/ping").status_code == 200


def test_dev_routes_are_hidden_in_production(client):
    use_settings(environment="production", gemini_api_key="x")
    assert client.post("/v1/dev/ticket", json={}).status_code == 404
    assert client.post("/v1/dev/gemini").status_code == 404


def test_gemini_check_says_503_without_a_key(client):
    response = client.post("/v1/dev/gemini")
    assert response.status_code == 503
    assert "message" in response.json()


def test_production_needs_every_secret():
    settings = Settings(_env_file=None, environment="production", brain_api_key="same", ticket_secret="same")
    problems = settings.problems()
    assert "GEMINI_API_KEY" in problems
    assert any("must differ" in problem for problem in problems)
    assert Settings(_env_file=None, environment="local").problems() == []

def test_browser_pages_may_call_health(client):
    response = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"