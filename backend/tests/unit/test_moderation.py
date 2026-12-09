"""Unit tests for US-022's logic: suspending a member's account (AC-050, AC-051)."""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, MODERATOR_ROLE, USER_ROLE, current_user, ensure_user, find_user
from app.models import UserSession
from app.routers.moderation import suspend_user


def _make_member(db_session: Session, role: str = USER_ROLE):
    """Creates a member with a unique email and the given role, and returns it."""
    email = f"member-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=role)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


# AC-050: an admin suspends a member's account; the account is marked suspended.
def test_ac050_admin_suspends_a_member_account(db_session: Session) -> None:
    admin = _make_member(db_session, role=ADMIN_ROLE)
    target = _make_member(db_session)

    result = suspend_user(target.id, db_session, admin)

    assert result.id == target.id
    assert result.suspended is True
    stored = find_user(db_session, target.email)
    assert stored is not None
    assert stored.suspended is True


# AC-050: a moderator, not only an admin, can suspend an account.
def test_ac050_moderator_can_also_suspend_account(db_session: Session) -> None:
    moderator = _make_member(db_session, role=MODERATOR_ROLE)
    target = _make_member(db_session)

    result = suspend_user(target.id, db_session, moderator)

    assert result.suspended is True


# AC-050, NFR-004: suspending a member ends their active sessions, so the token they
# were signed in with no longer reaches a member-only page.
def test_ac050_suspend_ends_the_members_active_sessions(db_session: Session) -> None:
    from app.auth import issue_session

    admin = _make_member(db_session, role=ADMIN_ROLE)
    target = _make_member(db_session)
    token = issue_session(db_session, target)
    db_session.commit()

    suspend_user(target.id, db_session, admin)

    sessions = db_session.scalars(select(UserSession).where(UserSession.user_id == target.id)).all()
    assert sessions
    assert all(s.revoked_at is not None for s in sessions)

    from fastapi.security import HTTPAuthorizationCredentials

    credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    with pytest.raises(HTTPException) as excinfo:
        current_user(credentials, db_session)
    assert excinfo.value.status_code == 401


# AC-050, NFR-006: a regular member is refused when attempting to suspend an account,
# and the target account is unaffected.
def test_ac050_regular_member_cannot_suspend_an_account(db_session: Session) -> None:
    member = _make_member(db_session)
    target = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        suspend_user(target.id, db_session, member)

    assert excinfo.value.status_code == 403
    stored = find_user(db_session, target.email)
    assert stored is not None
    assert stored.suspended is False


# AC-050: suspending an account that does not exist is reported as not found.
def test_ac050_suspend_unknown_user_is_not_found(db_session: Session) -> None:
    admin = _make_member(db_session, role=ADMIN_ROLE)

    with pytest.raises(HTTPException) as excinfo:
        suspend_user(str(uuid4()), db_session, admin)

    assert excinfo.value.status_code == 404
