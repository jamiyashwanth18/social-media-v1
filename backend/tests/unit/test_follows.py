"""Unit tests for US-011's logic: following another member. Uses the shared
`db_session` fixture (tests/conftest.py); no test here carries a test case ID
(TESTING.md: those belong only to integration and E2E tests).
"""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user_by_username
from app.models import Follow
from app.routers.users import follow_user, get_profile


def _make_member(db_session: Session) -> str:
    """Creates a member with a unique username and returns it."""
    username = f"member-{uuid4().hex[:12]}"
    email = f"{username}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(
        db_session,
        email=email,
        password=pw,
        role=USER_ROLE,
        username=username,
        display_name="Display Name",
        bio="A short bio.",
    )
    db_session.commit()
    return username


# AC-026: following a member creates a follow and raises the followed member's count.
def test_ac026_follow_user_creates_a_follow_and_raises_follower_count(
    db_session: Session,
) -> None:
    alice_username = _make_member(db_session)
    bob_username = _make_member(db_session)
    alice = find_user_by_username(db_session, alice_username)
    bob = find_user_by_username(db_session, bob_username)
    assert alice is not None and bob is not None

    result = follow_user(bob.id, db_session, alice)

    assert result.following is True
    profile = get_profile(bob_username, db_session)
    assert profile.followers_count == 1
    follow = db_session.scalars(
        select(Follow).where(Follow.follower_id == alice.id, Follow.followed_id == bob.id)
    ).first()
    assert follow is not None


# AC-026: following a member that does not exist is rejected as not found.
def test_ac026_follow_user_raises_user_not_found_for_an_unknown_id(
    db_session: Session,
) -> None:
    alice_username = _make_member(db_session)
    alice = find_user_by_username(db_session, alice_username)
    assert alice is not None

    with pytest.raises(HTTPException) as excinfo:
        follow_user(f"missing-{uuid4().hex[:12]}", db_session, alice)

    assert excinfo.value.status_code == 404


# AC-026: following an already-followed member does not create a second follow or
# double the follower count.
def test_ac026_follow_user_is_idempotent_and_does_not_double_the_count(
    db_session: Session,
) -> None:
    alice_username = _make_member(db_session)
    bob_username = _make_member(db_session)
    alice = find_user_by_username(db_session, alice_username)
    bob = find_user_by_username(db_session, bob_username)
    assert alice is not None and bob is not None

    follow_user(bob.id, db_session, alice)
    result = follow_user(bob.id, db_session, alice)

    assert result.following is True
    profile = get_profile(bob_username, db_session)
    assert profile.followers_count == 1
    follows = db_session.scalars(
        select(Follow).where(Follow.follower_id == alice.id, Follow.followed_id == bob.id)
    ).all()
    assert len(follows) == 1


# AC-027: a member cannot follow their own profile.
def test_ac027_follow_user_rejects_following_self(db_session: Session) -> None:
    alice_username = _make_member(db_session)
    alice = find_user_by_username(db_session, alice_username)
    assert alice is not None

    with pytest.raises(HTTPException) as excinfo:
        follow_user(alice.id, db_session, alice)

    assert excinfo.value.status_code == 400
    follow = db_session.scalars(
        select(Follow).where(Follow.follower_id == alice.id, Follow.followed_id == alice.id)
    ).first()
    assert follow is None
