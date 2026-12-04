import pytest

from app.auth import TicketError, make_ticket, read_ticket

SECRET = "test-ticket-secret"
CLAIMS = {"purpose": "live", "user_id": 7, "run_id": "run-1"}


def test_a_fresh_ticket_is_accepted():
    ticket = make_ticket(CLAIMS, SECRET, ttl_seconds=60, now=1000)
    claims = read_ticket(ticket, SECRET, "live", now=1030)
    assert claims["user_id"] == 7 and claims["run_id"] == "run-1"


@pytest.mark.parametrize(
    "ticket_secret, purpose, now",
    [
        ("another-secret", "live", 1030),  # signed with another secret
        (SECRET, "upload", 1030),  # made for something else
        (SECRET, "live", 1061),  # expired
    ],
)
def test_bad_tickets_are_refused(ticket_secret, purpose, now):
    ticket = make_ticket(CLAIMS, ticket_secret, ttl_seconds=60, now=1000)
    with pytest.raises(TicketError):
        read_ticket(ticket, SECRET, purpose, now=now)


def test_a_changed_ticket_is_refused():
    body, signature = make_ticket(CLAIMS, SECRET, ttl_seconds=60, now=1000).split(".")
    forged = make_ticket({**CLAIMS, "user_id": 8}, SECRET, ttl_seconds=60, now=1000).split(".")[0]
    with pytest.raises(TicketError):
        read_ticket(f"{forged}.{signature}", SECRET, "live", now=1030)
    with pytest.raises(TicketError):
        read_ticket("not-a-ticket", SECRET, "live", now=1030)


def test_dev_route_makes_a_working_ticket(client):
    ticket = client.post("/v1/dev/ticket", json={"user_id": 3}).json()["ticket"]
    assert read_ticket(ticket, SECRET, "live")["user_id"] == 3