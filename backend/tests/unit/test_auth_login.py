"""Unit tests for US-002.1: POST /auth/login's credential checks (AC-004, AC-005).

Uses the shared `db_session` fixture (tests/conftest.py); calls `app.auth.login`
directly, the same function the router wires up, so these stay unit tests rather than
integration tests (which the Test Writer owns, under tests/integration/).
"""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, LoginRequest, ensure_user, find_user, login
from app.errors import ACCOUNT_SUSPENDED, INVALID_CREDENTIALS


def _email() -> str:
    return f"login-{uuid4().hex[:12]}@example.com"


# AC-004: correct credentials sign the member in and hand back a session token.
def test_ac004_login_issues_a_token_for_correct_credentials(db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    response = login(LoginRequest(email=email, password=pw), db_session)

    assert response.token


# AC-005, NFR-005: a wrong password is refused with the generic invalid-credentials
# message, naming neither field.
def test_ac005_login_rejects_a_wrong_password_with_the_generic_message(
    db_session: Session,
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    with pytest.raises(HTTPException) as excinfo:
        login(LoginRequest(email=email, password=pw + "x"), db_session)

    assert excinfo.value.status_code == INVALID_CREDENTIALS.status_code
    assert excinfo.value.detail == INVALID_CREDENTIALS.detail


# AC-005, NFR-005: an unknown email gets the exact same message as a wrong password, so
# a reader cannot tell the email itself was unrecognised.
def test_ac005_login_rejects_an_unknown_email_with_the_same_generic_message(
    db_session: Session,
) -> None:
    with pytest.raises(HTTPException) as wrong_password_excinfo:
        login(LoginRequest(email=_email(), password="whatever1"), db_session)

    assert wrong_password_excinfo.value.status_code == INVALID_CREDENTIALS.status_code
    assert wrong_password_excinfo.value.detail == INVALID_CREDENTIALS.detail


# AC-051: a suspended account is refused sign-in, even with the correct password, with
# its own suspension message rather than the generic invalid-credentials one.
def test_ac051_login_rejects_a_suspended_account_with_the_suspension_message(
    db_session: Session,
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    user.suspended = True
    db_session.commit()

    with pytest.raises(HTTPException) as excinfo:
        login(LoginRequest(email=email, password=pw), db_session)

    assert excinfo.value.status_code == ACCOUNT_SUSPENDED.status_code
    assert excinfo.value.detail == ACCOUNT_SUSPENDED.detail
