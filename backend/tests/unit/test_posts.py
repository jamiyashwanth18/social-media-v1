"""Unit tests for US-007's logic: publishing a short plain-text post."""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.routers.posts import MAX_POST_LENGTH, create_post, validate_post_text
from app.schemas import PostCreateRequest


def _make_member(db_session: Session):
    """Creates a member with a unique email and returns it."""
    email = f"member-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


# AC-017: a signed-in member can publish a post within the character limit; it is
# persisted and comes back with its creation time.
def test_ac017_create_post_persists_text_and_returns_created_time(db_session: Session) -> None:
    user = _make_member(db_session)
    body = PostCreateRequest(text="Enjoying a quiet Tuesday afternoon.")

    result = create_post(body, db_session, user)

    assert result.content == "Enjoying a quiet Tuesday afternoon."
    assert result.created_at is not None
    assert result.id


# AC-018: text right at the character limit is accepted.
def test_ac018_validate_post_text_accepts_text_at_the_limit() -> None:
    text = "a" * MAX_POST_LENGTH

    assert validate_post_text(text) == text


# AC-018: text longer than the ~500 character limit is rejected.
def test_ac018_validate_post_text_rejects_text_over_the_limit() -> None:
    with pytest.raises(HTTPException) as excinfo:
        validate_post_text("a" * (MAX_POST_LENGTH + 1))

    assert excinfo.value.status_code == 400


# AC-019: an empty post is rejected.
def test_ac019_validate_post_text_rejects_empty_text() -> None:
    with pytest.raises(HTTPException) as excinfo:
        validate_post_text("")

    assert excinfo.value.status_code == 400


# AC-019: a post made only of whitespace is also rejected: trimmed, it has no text.
def test_ac019_validate_post_text_rejects_whitespace_only_text() -> None:
    with pytest.raises(HTTPException) as excinfo:
        validate_post_text("   ")

    assert excinfo.value.status_code == 400
