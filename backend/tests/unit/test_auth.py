"""Unit tests for US-001's logic: password hashing, uniqueness checks, password
strength and session creation/lookup. Uses the shared `db_session` fixture
(tests/conftest.py) for anything that touches the database; no test here carries a test
case ID (TESTING.md: those belong only to integration and E2E tests).
"""

import secrets
from datetime import timedelta
from uuid import uuid4

import pytest
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import (
    IDLE_TIMEOUT,
    USER_ROLE,
    _hash_token,
    _now,
    current_user,
    ensure_user,
    find_user,
    find_user_by_username,
    hash_password,
    issue_session,
    verify_password,
)
from app.models import UserSession
from app.schemas import RegisterRequest


def _email() -> str:
    return f"unit-{uuid4().hex[:12]}@example.com"


def _strong_password() -> str:
    """A password that meets the minimum strength rule, generated fresh each call."""
    return f"Str0ng-{secrets.token_urlsafe(8)}"


def _bearer_credentials(token: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


def _session_record(db_session: Session, token: str) -> UserSession | None:
    return db_session.scalars(
        select(UserSession).where(UserSession.token_hash == _hash_token(token))
    ).first()


# AC-001 / NFR-001: the password is stored only as a bcrypt hash, never in plain text.
def test_ac001_hash_password_never_stores_plaintext() -> None:
    pw = _strong_password()

    hashed = hash_password(pw)

    assert hashed != pw
    assert verify_password(pw, hashed)
    assert not verify_password(pw + "x", hashed)


def test_ac001_verify_password_rejects_a_value_that_is_not_a_bcrypt_hash() -> None:
    assert verify_password("anything", "not-a-bcrypt-hash") is False


# AC-002: registering with an email or a username that is already registered is rejected.
def test_ac002_ensure_user_does_not_duplicate_an_existing_email(db_session: Session) -> None:
    email = _email()
    pw = _strong_password()

    created_first = ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    created_second = ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    assert created_first is True
    assert created_second is False


def test_ac002_find_user_by_username_finds_the_account_that_owns_it(db_session: Session) -> None:
    email = _email()
    username = f"unit_{uuid4().hex[:12]}"
    ensure_user(
        db_session, email=email, password=_strong_password(), role=USER_ROLE, username=username
    )

    found = find_user_by_username(db_session, username)
    missing = find_user_by_username(db_session, f"never-{uuid4().hex[:8]}")

    assert found is not None
    assert found.email == email
    assert missing is None


def test_ac002_find_user_finds_by_email(db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=_strong_password(), role=USER_ROLE)

    assert find_user(db_session, email) is not None
    assert find_user(db_session, f"never-{uuid4().hex[:8]}@example.com") is None


# AC-003 / NFR-002: a password that fails the minimum strength rule is rejected.
@pytest.mark.parametrize(
    "weak",
    ["12345", "short1", "alllowercaseletters", "12345678"],
)
def test_ac003_rejects_a_password_below_the_minimum_strength_rule(weak: str) -> None:
    with pytest.raises(ValidationError) as excinfo:
        RegisterRequest(
            email="someone@example.com",
            username="someone",
            display_name="Someone",
            bio="Bio",
            password=weak,
        )

    assert any(error["loc"] == ("password",) for error in excinfo.value.errors())


def test_ac003_accepts_a_password_that_meets_the_minimum_strength_rule() -> None:
    pw = _strong_password()

    request = RegisterRequest(
        email="someone@example.com",
        username="someone",
        display_name="Someone",
        bio="Bio",
        password=pw,
    )

    assert request.password == pw


def test_ac003_rejects_a_blank_required_field() -> None:
    with pytest.raises(ValidationError) as excinfo:
        RegisterRequest(
            email="someone@example.com",
            username="",
            display_name="Someone",
            bio="Bio",
            password=_strong_password(),
        )

    assert any(error["loc"] == ("username",) for error in excinfo.value.errors())


# Session creation and lookup (US-001.2): GET /auth/me's current_user dependency.
def test_ac001_issue_session_lets_current_user_look_the_token_up(db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=_strong_password(), role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None

    token = issue_session(db_session, user)

    record = _session_record(db_session, token)
    assert record is not None
    assert record.user_id == user.id


def test_current_user_refuses_a_token_with_no_session(db_session: Session) -> None:
    with pytest.raises(Exception) as excinfo:
        current_user(credentials=_bearer_credentials("not-a-real-token"), session=db_session)

    assert getattr(excinfo.value, "status_code", None) == 401


def test_current_user_refuses_a_revoked_session(db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=_strong_password(), role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_session(db_session, user)
    record = _session_record(db_session, token)
    assert record is not None
    record.revoked_at = _now()
    db_session.flush()

    with pytest.raises(Exception) as excinfo:
        current_user(credentials=_bearer_credentials(token), session=db_session)

    assert getattr(excinfo.value, "status_code", None) == 401


def test_current_user_refuses_a_session_idle_too_long(db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=_strong_password(), role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_session(db_session, user)
    record = _session_record(db_session, token)
    assert record is not None
    record.last_active_at = _now() - IDLE_TIMEOUT - timedelta(minutes=1)
    db_session.flush()

    with pytest.raises(Exception) as excinfo:
        current_user(credentials=_bearer_credentials(token), session=db_session)

    assert getattr(excinfo.value, "status_code", None) == 401


def test_current_user_accepts_a_freshly_issued_session(db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=_strong_password(), role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    token = issue_session(db_session, user)

    found = current_user(credentials=_bearer_credentials(token), session=db_session)

    assert found.id == user.id
