"""Unit tests for US-017's logic: deleting a reply you wrote."""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.routers.posts import create_post, create_reply, list_replies
from app.routers.replies import delete_reply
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


# AC-040: the owner deletes their own reply; it is removed and no longer listed.
def test_ac040_delete_reply_removes_own_reply(db_session: Session) -> None:
    owner = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Hello world."), db_session, owner)
    reply = create_reply(post.id, ReplyCreateRequest(text="Nice post!"), db_session, owner)

    result = delete_reply(reply.id, db_session, owner)

    assert result.deleted is True
    from app.models import Reply

    assert db_session.get(Reply, reply.id) is None


# AC-040: deleting a reply that no longer exists (already deleted, or never existed)
# is reported as not found.
def test_ac040_delete_reply_raises_reply_not_found_for_an_unknown_id(
    db_session: Session,
) -> None:
    owner = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        delete_reply(str(uuid4()), db_session, owner)

    assert excinfo.value.status_code == 404


# AC-041, NFR-006: a member who does not own the reply is not permitted to delete it,
# and the reply remains afterwards.
def test_ac041_delete_reply_rejects_a_non_owner(db_session: Session) -> None:
    owner = _make_member(db_session)
    other = _make_member(db_session)
    post = create_post(PostCreateRequest(text="My thoughts on AI"), db_session, owner)
    reply = create_reply(post.id, ReplyCreateRequest(text="Interesting take"), db_session, other)

    with pytest.raises(HTTPException) as excinfo:
        delete_reply(reply.id, db_session, owner)

    assert excinfo.value.status_code == 403
    from app.models import Reply

    assert db_session.get(Reply, reply.id) is not None


# AC-024: a logged-out visitor can read a post's replies without being signed in.
def test_ac024_list_replies_is_public_to_a_logged_out_visitor(db_session: Session) -> None:
    owner = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Read my replies."), db_session, owner)
    create_reply(post.id, ReplyCreateRequest(text="Nice one"), db_session, owner)
    create_reply(post.id, ReplyCreateRequest(text="Agreed"), db_session, owner)

    result = list_replies(post.id, db_session)

    assert {reply.content for reply in result.replies} == {"Nice one", "Agreed"}
