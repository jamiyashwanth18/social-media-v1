"""Unit tests for US-004's logic: the public profile and its posts. Uses the shared
`db_session` fixture (tests/conftest.py); no test here carries a test case ID
(TESTING.md: those belong only to integration and E2E tests).
"""

import secrets
from datetime import timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, _now, ensure_user, find_user_by_username
from app.models import Post
from app.routers.users import get_profile, get_profile_posts


def _make_member(db_session: Session) -> str:
    """Creates a member with a unique username and returns it."""
    username = f"member-{uuid4().hex[:12]}"
    email = f"{username}@example.com"
    ensure_user(
        db_session,
        email=email,
        password=secrets.token_urlsafe(16),
        role=USER_ROLE,
        username=username,
        display_name="Display Name",
        bio="A short bio.",
    )
    db_session.commit()
    return username


def _add_post(db_session: Session, user_id: str, content: str, *, age: timedelta) -> None:
    db_session.add(
        Post(
            id=str(uuid4()),
            user_id=user_id,
            content=content,
            created_at=_now() - age,
        )
    )
    db_session.commit()


# AC-011: the profile shows the member's username, display name and bio.
def test_ac011_get_profile_returns_username_display_name_and_bio(db_session: Session) -> None:
    username = _make_member(db_session)

    profile = get_profile(username, db_session)

    assert profile.username == username
    assert profile.display_name == "Display Name"
    assert profile.bio == "A short bio."


# AC-011: an unknown username is reported as not found.
def test_ac011_get_profile_raises_user_not_found_for_an_unknown_username(
    db_session: Session,
) -> None:
    with pytest.raises(HTTPException) as excinfo:
        get_profile(f"nobody-{uuid4().hex[:12]}", db_session)

    assert excinfo.value.status_code == 404


# AC-011: the posts list shows every post the member made, newest first.
def test_ac011_get_profile_posts_lists_posts_newest_first(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    _add_post(db_session, user.id, "older post", age=timedelta(minutes=10))
    _add_post(db_session, user.id, "newer post", age=timedelta(minutes=1))

    result = get_profile_posts(username, db_session, page=1, page_size=20)

    assert result.total == 2
    assert [post.content for post in result.posts] == ["newer post", "older post"]


# AC-011: the posts list is paginated.
def test_ac011_get_profile_posts_paginates(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    for i in range(3):
        _add_post(db_session, user.id, f"post {i}", age=timedelta(minutes=i))

    page_one = get_profile_posts(username, db_session, page=1, page_size=2)
    page_two = get_profile_posts(username, db_session, page=2, page_size=2)

    assert len(page_one.posts) == 2
    assert len(page_two.posts) == 1
    assert page_one.total == 3
    assert page_two.total == 3


# AC-011: an unknown username is reported as not found for the posts list too.
def test_ac011_get_profile_posts_raises_user_not_found_for_an_unknown_username(
    db_session: Session,
) -> None:
    with pytest.raises(HTTPException) as excinfo:
        get_profile_posts(f"nobody-{uuid4().hex[:12]}", db_session, page=1, page_size=20)

    assert excinfo.value.status_code == 404
