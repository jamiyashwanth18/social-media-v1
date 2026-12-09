"""Unit tests for US-016's logic: replying to a post with short plain text."""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.routers.posts import (
    MAX_REPLY_LENGTH,
    create_post,
    create_reply,
    list_replies,
    validate_reply_text,
)
from app.schemas import PostCreateRequest, ReplyCreateRequest


def _make_member(db_session: Session):
    """Creates a member with a unique email and returns it."""
    email = f"member-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


# AC-038: a signed-in member can reply within the character limit; the reply is
# persisted and comes back showing the replying member's username and creation time.
def test_ac038_create_reply_shows_username_and_created_time(db_session: Session) -> None:
    author = _make_member(db_session)
    replier = _make_member(db_session)
    post = create_post(
        PostCreateRequest(text="Loving this sunny weather today!"), db_session, author
    )

    result = create_reply(
        post.id, ReplyCreateRequest(text="Totally agree, perfect for a walk!"), db_session, replier
    )

    assert result.content == "Totally agree, perfect for a walk!"
    assert result.username == replier.username
    assert result.post_id == post.id
    assert result.created_at is not None
    assert result.id


# AC-038: a post's replies list shows the new reply, with its author's username.
def test_ac038_list_replies_returns_the_new_reply(db_session: Session) -> None:
    author = _make_member(db_session)
    replier = _make_member(db_session)
    post = create_post(
        PostCreateRequest(text="Loving this sunny weather today!"), db_session, author
    )
    create_reply(post.id, ReplyCreateRequest(text="Totally agree!"), db_session, replier)

    result = list_replies(post.id, db_session)

    assert len(result.replies) == 1
    assert result.replies[0].username == replier.username
    assert result.replies[0].content == "Totally agree!"


# AC-038: replies to a post that does not exist are reported as not found.
def test_ac038_create_reply_raises_post_not_found_for_an_unknown_id(db_session: Session) -> None:
    replier = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        create_reply(str(uuid4()), ReplyCreateRequest(text="Hello"), db_session, replier)

    assert excinfo.value.status_code == 404


# AC-038: listing replies to a post that does not exist is reported as not found.
def test_ac038_list_replies_raises_post_not_found_for_an_unknown_id(db_session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        list_replies(str(uuid4()), db_session)

    assert excinfo.value.status_code == 404


# AC-039: text right at the character limit is accepted.
def test_ac039_validate_reply_text_accepts_text_at_the_limit() -> None:
    text = "a" * MAX_REPLY_LENGTH

    assert validate_reply_text(text) == text


# AC-039: text longer than the character limit is rejected.
def test_ac039_validate_reply_text_rejects_text_over_the_limit() -> None:
    with pytest.raises(HTTPException) as excinfo:
        validate_reply_text("a" * (MAX_REPLY_LENGTH + 1))

    assert excinfo.value.status_code == 400


# AC-039: an empty reply is rejected.
def test_ac039_validate_reply_text_rejects_empty_text() -> None:
    with pytest.raises(HTTPException) as excinfo:
        validate_reply_text("")

    assert excinfo.value.status_code == 400


# AC-039: a reply made only of whitespace is also rejected: trimmed, it has no text.
def test_ac039_validate_reply_text_rejects_whitespace_only_text() -> None:
    with pytest.raises(HTTPException) as excinfo:
        validate_reply_text("   ")

    assert excinfo.value.status_code == 400


# AC-039: an over-limit reply submitted through create_reply is rejected and no reply
# is created.
def test_ac039_create_reply_rejects_text_over_the_limit(db_session: Session) -> None:
    author = _make_member(db_session)
    replier = _make_member(db_session)
    post = create_post(
        PostCreateRequest(text="Loving this sunny weather today!"), db_session, author
    )

    with pytest.raises(HTTPException) as excinfo:
        create_reply(
            post.id, ReplyCreateRequest(text="a" * (MAX_REPLY_LENGTH + 1)), db_session, replier
        )

    assert excinfo.value.status_code == 400
    assert len(list_replies(post.id, db_session).replies) == 0


# AC-039: an empty reply submitted through create_reply is rejected and no reply is
# created.
def test_ac039_create_reply_rejects_empty_text(db_session: Session) -> None:
    author = _make_member(db_session)
    replier = _make_member(db_session)
    post = create_post(
        PostCreateRequest(text="Loving this sunny weather today!"), db_session, author
    )

    with pytest.raises(HTTPException) as excinfo:
        create_reply(post.id, ReplyCreateRequest(text=""), db_session, replier)

    assert excinfo.value.status_code == 400
    assert len(list_replies(post.id, db_session).replies) == 0
