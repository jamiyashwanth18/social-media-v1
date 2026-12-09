"""Unit tests for US-004's logic: the public profile and its posts. Uses the shared
`db_session` fixture (tests/conftest.py); no test here carries a test case ID
(TESTING.md: those belong only to integration and E2E tests).
"""

import secrets
from datetime import timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import (
    USER_ROLE,
    _now,
    current_user,
    ensure_user,
    find_user,
    find_user_by_username,
    issue_session,
)
from app.models import Follow, Post, UserSession
from app.routers.feed import get_home_feed
from app.routers.users import (
    delete_account,
    edit_profile,
    get_profile,
    get_profile_posts,
    unfollow_user,
)
from app.schemas import EditProfileRequest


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


def _add_follow(db_session: Session, follower_id: str, followed_id: str) -> None:
    db_session.add(
        Follow(
            id=str(uuid4()),
            follower_id=follower_id,
            followed_id=followed_id,
            created_at=_now(),
        )
    )
    db_session.commit()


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


# AC-013: the profile shows how many members follow it and how many it follows.
def test_ac013_get_profile_returns_follower_and_following_counts(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    follower_one = _make_member(db_session)
    follower_two = _make_member(db_session)
    follower_three = _make_member(db_session)
    followed_one = _make_member(db_session)
    followed_two = _make_member(db_session)
    follower_one_user = find_user_by_username(db_session, follower_one)
    follower_two_user = find_user_by_username(db_session, follower_two)
    follower_three_user = find_user_by_username(db_session, follower_three)
    followed_one_user = find_user_by_username(db_session, followed_one)
    followed_two_user = find_user_by_username(db_session, followed_two)
    assert follower_one_user and follower_two_user and follower_three_user
    assert followed_one_user and followed_two_user
    _add_follow(db_session, follower_one_user.id, user.id)
    _add_follow(db_session, follower_two_user.id, user.id)
    _add_follow(db_session, follower_three_user.id, user.id)
    _add_follow(db_session, user.id, followed_one_user.id)
    _add_follow(db_session, user.id, followed_two_user.id)

    profile = get_profile(username, db_session)

    assert profile.followers_count == 3
    assert profile.following_count == 2


# AC-013: a member with no relationships shows zero counts.
def test_ac013_get_profile_returns_zero_counts_with_no_relationships(
    db_session: Session,
) -> None:
    username = _make_member(db_session)

    profile = get_profile(username, db_session)

    assert profile.followers_count == 0
    assert profile.following_count == 0


# AC-014: a new follow is reflected in the follower count on the next profile read.
def test_ac014_get_profile_reflects_a_new_follow(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    follower_username = _make_member(db_session)
    follower_user = find_user_by_username(db_session, follower_username)
    assert follower_user is not None

    before = get_profile(username, db_session)
    _add_follow(db_session, follower_user.id, user.id)
    after = get_profile(username, db_session)

    assert before.followers_count == 0
    assert after.followers_count == 1


# AC-014: an unfollow is reflected in the follower count on the next profile read.
def test_ac014_get_profile_reflects_an_unfollow(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    follower_username = _make_member(db_session)
    follower_user = find_user_by_username(db_session, follower_username)
    assert follower_user is not None
    _add_follow(db_session, follower_user.id, user.id)

    before = get_profile(username, db_session)
    db_session.query(Follow).filter(
        Follow.follower_id == follower_user.id, Follow.followed_id == user.id
    ).delete()
    db_session.commit()
    after = get_profile(username, db_session)

    assert before.followers_count == 1
    assert after.followers_count == 0


# AC-011: an unknown username is reported as not found for the posts list too.
def test_ac011_get_profile_posts_raises_user_not_found_for_an_unknown_username(
    db_session: Session,
) -> None:
    with pytest.raises(HTTPException) as excinfo:
        get_profile_posts(f"nobody-{uuid4().hex[:12]}", db_session, page=1, page_size=20)

    assert excinfo.value.status_code == 404


# AC-015: updating the display name and bio is reflected on the profile.
def test_ac015_edit_profile_updates_display_name_and_bio(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    body = EditProfileRequest(
        display_name="Diana Prince", bio="Writer and traveller based in Austin"
    )

    result = edit_profile(body, db_session, user)

    assert result.display_name == "Diana Prince"
    assert result.bio == "Writer and traveller based in Austin"
    reloaded = find_user_by_username(db_session, username)
    assert reloaded is not None
    assert reloaded.display_name == "Diana Prince"
    assert reloaded.bio == "Writer and traveller based in Austin"


# AC-016: a bio longer than the allowed length is rejected before the route body runs.
def test_ac016_edit_profile_request_rejects_a_bio_over_the_allowed_length() -> None:
    with pytest.raises(ValidationError):
        EditProfileRequest(display_name="Diana Prince", bio="a" * 501)


# AC-028: unfollowing a currently-followed member removes the relationship and the
# follower count drops by one on the next profile read.
def test_ac028_unfollow_user_removes_the_follow_and_drops_the_follower_count(
    db_session: Session,
) -> None:
    follower_username = _make_member(db_session)
    follower = find_user_by_username(db_session, follower_username)
    target_username = _make_member(db_session)
    target = find_user_by_username(db_session, target_username)
    assert follower is not None and target is not None
    _add_follow(db_session, follower.id, target.id)

    before = get_profile(target_username, db_session)
    result = unfollow_user(target.id, db_session, follower)
    after = get_profile(target_username, db_session)

    assert before.followers_count == 1
    assert result.following is False
    assert after.followers_count == 0
    remaining = (
        db_session.query(Follow)
        .filter(Follow.follower_id == follower.id, Follow.followed_id == target.id)
        .first()
    )
    assert remaining is None


# AC-028: a member's posts stop appearing in the caller's home feed once unfollowed.
def test_ac028_unfollow_user_removes_their_posts_from_the_home_feed(
    db_session: Session,
) -> None:
    follower_username = _make_member(db_session)
    follower = find_user_by_username(db_session, follower_username)
    target_username = _make_member(db_session)
    target = find_user_by_username(db_session, target_username)
    assert follower is not None and target is not None
    _add_follow(db_session, follower.id, target.id)
    _add_post(db_session, target.id, "Hello from target", age=timedelta(minutes=1))

    before = get_home_feed(db_session, follower, page=1, page_size=20)
    unfollow_user(target.id, db_session, follower)
    after = get_home_feed(db_session, follower, page=1, page_size=20)

    assert any(post.content == "Hello from target" for post in before.posts)
    assert all(post.content != "Hello from target" for post in after.posts)


# AC-028: unfollowing a member that is not currently followed is rejected rather than
# silently accepted.
def test_ac028_unfollow_user_rejects_a_member_not_currently_followed(
    db_session: Session,
) -> None:
    follower_username = _make_member(db_session)
    follower = find_user_by_username(db_session, follower_username)
    target_username = _make_member(db_session)
    target = find_user_by_username(db_session, target_username)
    assert follower is not None and target is not None

    with pytest.raises(HTTPException) as excinfo:
        unfollow_user(target.id, db_session, follower)

    assert excinfo.value.status_code == 400


# AC-028: unfollowing an id that does not belong to any member raises not found.
def test_ac028_unfollow_user_raises_user_not_found_for_an_unknown_id(
    db_session: Session,
) -> None:
    follower_username = _make_member(db_session)
    follower = find_user_by_username(db_session, follower_username)
    assert follower is not None

    with pytest.raises(HTTPException) as excinfo:
        unfollow_user(str(uuid4()), db_session, follower)

    assert excinfo.value.status_code == 404


# AC-008, NFR-007: deleting the account removes the account itself, its posts and
# every follow relationship it was part of, on either side.
def test_ac008_delete_account_removes_account_posts_and_follows(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    _add_post(db_session, user.id, "my post", age=timedelta(minutes=1))
    other_username = _make_member(db_session)
    other = find_user_by_username(db_session, other_username)
    assert other is not None
    _add_follow(db_session, user.id, other.id)
    _add_follow(db_session, other.id, user.id)

    result = delete_account(db_session, user)

    assert result.deleted is True
    assert find_user_by_username(db_session, username) is None
    assert db_session.query(Post).filter(Post.user_id == user.id).first() is None
    remaining_follows = (
        db_session.query(Follow)
        .filter((Follow.follower_id == user.id) | (Follow.followed_id == user.id))
        .first()
    )
    assert remaining_follows is None


# AC-009: once the account is deleted, signing in with the old credentials fails
# because the account no longer exists.
def test_ac009_delete_account_makes_old_credentials_unusable(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    email = user.email

    delete_account(db_session, user)

    assert find_user(db_session, email) is None


# AC-008, NFR-004: deleting the account ends every active session, not just the one
# that performed the deletion.
def test_ac008_delete_account_ends_every_active_session(db_session: Session) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    issue_session(db_session, user)
    issue_session(db_session, user)
    db_session.commit()

    delete_account(db_session, user)

    sessions = db_session.scalars(select(UserSession).where(UserSession.user_id == user.id)).all()
    assert sessions == []


# AC-024: a logged-out visitor can read a member's public profile and their posts,
# neither route taking a signed-in caller.
def test_ac024_get_profile_and_posts_are_public_to_a_logged_out_visitor(
    db_session: Session,
) -> None:
    username = _make_member(db_session)
    user = find_user_by_username(db_session, username)
    assert user is not None
    _add_post(db_session, user.id, "visible to guests", age=timedelta(minutes=1))

    profile = get_profile(username, db_session)
    posts = get_profile_posts(username, db_session, page=1, page_size=20)

    assert profile.username == username
    assert [post.content for post in posts.posts] == ["visible to guests"]


# AC-025: a logged-out visitor (no credentials) is refused before a follow is
# recorded, since POST /users/{id}/follow depends on `current_user`.
def test_ac025_current_user_rejects_a_logged_out_visitor(db_session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        current_user(None, db_session)

    assert excinfo.value.status_code == 401
