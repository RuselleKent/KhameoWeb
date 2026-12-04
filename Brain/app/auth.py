"""Who may use the Brain.

1. Laravel → Brain (HTTP): the X-Brain-Key header must equal BRAIN_API_KEY.
2. Browser → Brain (live WebSocket, Phase 2): the browser brings a ticket that Laravel made for one run.
   A ticket is `<payload>.<signature>`: the payload is base64url JSON, the signature is HMAC-SHA256 of the
   payload with TICKET_SECRET, base64url without padding. Laravel makes it in PHP; see README.md.
"""

import base64
import hashlib
import hmac
import json
import secrets
import time

from fastapi import Depends, Header, HTTPException

from app.config import Settings, get_settings


class TicketError(Exception):
    """The ticket is missing, broken, expired, signed with another secret, or for another purpose."""


def require_api_key(
    x_brain_key: str | None = Header(default=None), settings: Settings = Depends(get_settings)
) -> None:
    expected = settings.brain_api_key
    if not expected and settings.is_local:
        return  # on your computer the key is optional
    if not expected or not secrets.compare_digest(x_brain_key or "", expected):
        raise HTTPException(status_code=401, detail="Missing or wrong X-Brain-Key.")


def make_ticket(claims: dict, secret: str, ttl_seconds: int, now: float | None = None) -> str:
    """What Laravel does in production. Here only for tests and the local dev route."""
    payload = {**claims, "exp": int((now or time.time()) + ttl_seconds)}
    body = _encode(json.dumps(payload, separators=(",", ":"), sort_keys=True).encode())
    return f"{body}.{_sign(body, secret)}"


def read_ticket(ticket: str, secret: str, purpose: str, now: float | None = None) -> dict:
    """Returns the ticket's claims, or raises TicketError."""
    if not secret:
        raise TicketError("The Brain has no TICKET_SECRET.")
    try:
        body, signature = ticket.split(".")
    except (AttributeError, ValueError) as error:
        raise TicketError("The ticket is not in the right format.") from error
    if not hmac.compare_digest(signature, _sign(body, secret)):
        raise TicketError("The ticket's signature is wrong.")
    try:
        claims = json.loads(_decode(body))
    except (ValueError, UnicodeDecodeError) as error:
        raise TicketError("The ticket can't be read.") from error
    if not isinstance(claims, dict) or claims.get("purpose") != purpose:
        raise TicketError("The ticket is for something else.")
    if not isinstance(claims.get("exp"), int) or claims["exp"] < (now or time.time()):
        raise TicketError("The ticket has expired.")
    return claims


def _sign(body: str, secret: str) -> str:
    return _encode(hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest())


def _encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _decode(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))