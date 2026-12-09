"""Unit tests for US-018's logic: creating notifications for follows, likes and
replies, and marking them as read. Uses the shared `db_session` fixture
(tests/conftest.py); no test here carries a test case ID (TESTING.md: those belong
only to integration and E2E tests).
"""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user_by_username
from app.routers.notifications import list_notifications, mark_notifications_read
from app.routers.posts import create_post, create_reply, like_post
from app.routers.users import follow_user
from app.schemas import PostCreateRequest, ReplyCreateRequest


def _make_member(db_session: Session):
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
    return find_user_by_username(db_session, username)


# AC-042: following a member creates a notification for the followed member.
def test_ac042_follow_creates_a_notification_for_the_followed_member(
    db_session: Session,
) -> None:
    alice = _make_member(db_session)
    bob = _make_member(db_session)

    follow_user(alice.id, db_session, bob)
    result = list_notifications(db_session, alice)

    assert result.unread_count == 1
    assert len(result.notifications) == 1
    notification = result.notifications[0]
    assert notification.type == "follow"
    assert notification.actor_username == bob.username
    assert notification.post_id is None
    assert notification.read is False


# AC-042: following an already-followed member does not create a second notification.
def test_ac042_following_again_does_not_duplicate_the_notification(
    db_session: Session,
) -> None:
    alice = _make_member(db_session)
    bob = _make_member(db_session)

    follow_user(alice.id, db_session, bob)
    follow_user(alice.id, db_session, bob)
    result = list_notifications(db_session, alice)

    assert result.unread_count == 1
    assert len(result.notifications) == 1


# AC-043: liking a post creates a notification identifying the liker, the action and
# the post.
def test_ac043_like_creates_a_notification_identifying_member_action_and_post(
    db_session: Session,
) -> None:
    alice = _make_member(db_session)
    bob = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Hello world"), db_session, alice)

    like_post(post.id, db_session, bob)
    result = list_notifications(db_session, alice)

    assert result.unread_count == 1
    notification = result.notifications[0]
    assert notification.type == "like"
    assert notification.actor_username == bob.username
    assert notification.post_id == post.id


# AC-043: replying to a post creates a notification identifying the replier, the
# action and the post.
def test_ac043_reply_creates_a_notification_identifying_member_action_and_post(
    db_session: Session,
) -> None:
    alice = _make_member(db_session)
    bob = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Good morning"), db_session, alice)

    create_reply(post.id, ReplyCreateRequest(text="Nice post!"), db_session, bob)
    result = list_notifications(db_session, alice)

    assert result.unread_count == 1
    notification = result.notifications[0]
    assert notification.type == "reply"
    assert notification.actor_username == bob.username
    assert notification.post_id == post.id


# AC-042, AC-043: a member's own activity on their own content never notifies them.
def test_ac043_liking_own_post_does_not_notify_self(db_session: Session) -> None:
    alice = _make_member(db_session)
    post = create_post(PostCreateRequest(text="My own post"), db_session, alice)

    like_post(post.id, db_session, alice)
    result = list_notifications(db_session, alice)

    assert result.unread_count == 0
    assert result.notifications == []


# AC-044: marking notifications as read flips every unread notification to read and
# drops the unread count to zero.
def test_ac044_mark_notifications_read_updates_state_and_count(db_session: Session) -> None:
    alice = _make_member(db_session)
    bob = _make_member(db_session)
    carol = _make_member(db_session)
    post = create_post(PostCreateRequest(text="A post"), db_session, alice)

    follow_user(alice.id, db_session, bob)
    like_post(post.id, db_session, carol)

    before = list_notifications(db_session, alice)
    assert before.unread_count == 2

    result = mark_notifications_read(db_session, alice)
    assert result.marked_read is True
    assert result.unread_count == 0

    after = list_notifications(db_session, alice)
    assert after.unread_count == 0
    assert all(notification.read for notification in after.notifications)


# AC-044: marking notifications as read when none are unread is a no-op that still
# succeeds with an unread count of zero.
def test_ac044_mark_notifications_read_with_nothing_unread_is_a_no_op(
    db_session: Session,
) -> None:
    alice = _make_member(db_session)

    result = mark_notifications_read(db_session, alice)

    assert result.marked_read is True
    assert result.unread_count == 0


def test_ac042_follow_rejects_following_self_without_notifying(db_session: Session) -> None:
    alice = _make_member(db_session)

    with pytest.raises(HTTPException):
        follow_user(alice.id, db_session, alice)

    result = list_notifications(db_session, alice)
    assert result.unread_count == 0
