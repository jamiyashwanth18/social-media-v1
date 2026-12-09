"""Unit tests for US-007's logic: publishing a short plain-text post."""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_user, ensure_user, find_user
from app.models import Like
from app.routers.posts import (
    MAX_POST_LENGTH,
    create_post,
    delete_post,
    edit_post,
    get_post,
    like_post,
    unlike_post,
    validate_post_text,
)
from app.schemas import PostCreateRequest, PostEditRequest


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


# AC-020: the owner edits their own post within the limit; the text updates and the
# post is marked as edited.
def test_ac020_edit_post_updates_text_and_marks_edited(db_session: Session) -> None:
    user = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Original text."), db_session, user)

    result = edit_post(post.id, PostEditRequest(text="Updated text."), db_session, user)

    assert result.content == "Updated text."
    assert result.edited is True


# AC-020: an edit whose new text is over the character limit is rejected and the post
# is left unchanged.
def test_ac020_edit_post_rejects_text_over_the_limit(db_session: Session) -> None:
    user = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Original text."), db_session, user)

    with pytest.raises(HTTPException) as excinfo:
        edit_post(post.id, PostEditRequest(text="a" * (MAX_POST_LENGTH + 1)), db_session, user)

    assert excinfo.value.status_code == 400


# AC-020: an edit to empty text is rejected and the post is left unchanged.
def test_ac020_edit_post_rejects_empty_text(db_session: Session) -> None:
    user = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Original text."), db_session, user)

    with pytest.raises(HTTPException) as excinfo:
        edit_post(post.id, PostEditRequest(text=""), db_session, user)

    assert excinfo.value.status_code == 400


# AC-021, NFR-006: a member who does not own the post is not permitted to edit it.
def test_ac021_edit_post_rejects_a_non_owner(db_session: Session) -> None:
    owner = _make_member(db_session)
    other = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Original text."), db_session, owner)

    with pytest.raises(HTTPException) as excinfo:
        edit_post(post.id, PostEditRequest(text="Hijacked text"), db_session, other)

    assert excinfo.value.status_code == 403


# AC-021: editing a post that does not exist is reported as not found.
def test_ac021_edit_post_raises_post_not_found_for_an_unknown_id(db_session: Session) -> None:
    user = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        edit_post(str(uuid4()), PostEditRequest(text="Some text"), db_session, user)

    assert excinfo.value.status_code == 404


# AC-022: the owner deletes their own post; it is gone from GET /posts/{id}.
def test_ac022_delete_post_removes_the_post(db_session: Session) -> None:
    user = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Soon gone."), db_session, user)

    result = delete_post(post.id, db_session, user)

    assert result.deleted is True
    with pytest.raises(HTTPException) as excinfo:
        get_post(post.id, db_session, None)
    assert excinfo.value.status_code == 404


# AC-022: deleting a post that does not exist is reported as not found.
def test_ac022_delete_post_raises_post_not_found_for_an_unknown_id(db_session: Session) -> None:
    user = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        delete_post(str(uuid4()), db_session, user)

    assert excinfo.value.status_code == 404


# AC-023, NFR-006: a member who does not own the post is not permitted to delete it,
# and the post remains afterwards.
def test_ac023_delete_post_rejects_a_non_owner(db_session: Session) -> None:
    owner = _make_member(db_session)
    other = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Mine, not yours."), db_session, owner)

    with pytest.raises(HTTPException) as excinfo:
        delete_post(post.id, db_session, other)

    assert excinfo.value.status_code == 403
    assert get_post(post.id, db_session, None).id == post.id


# AC-035: liking a post not yet liked raises its like count by one and marks it as
# liked by the caller.
def test_ac035_like_post_raises_count_and_marks_liked(db_session: Session) -> None:
    owner = _make_member(db_session)
    liker = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Worth a like."), db_session, owner)

    result = like_post(post.id, db_session, liker)

    assert result.like_count == 1
    assert result.liked_by_me is True


# AC-035: liking a post that does not exist is reported as not found and no like is
# recorded.
def test_ac035_like_post_raises_post_not_found_for_an_unknown_id(db_session: Session) -> None:
    liker = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        like_post(str(uuid4()), db_session, liker)

    assert excinfo.value.status_code == 404


# AC-036: removing a like from a previously liked post lowers its like count by one
# and the post no longer shows as liked by the caller.
def test_ac036_unlike_post_lowers_count_and_unmarks_liked(db_session: Session) -> None:
    owner = _make_member(db_session)
    liker = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Liked, then not."), db_session, owner)
    like_post(post.id, db_session, liker)

    result = unlike_post(post.id, db_session, liker)

    assert result.like_count == 0
    assert result.liked_by_me is False


# AC-036: removing a like that was never given leaves the like count unchanged and
# does not error.
def test_ac036_unlike_post_never_liked_leaves_count_unchanged(db_session: Session) -> None:
    owner = _make_member(db_session)
    other = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Never liked."), db_session, owner)

    result = unlike_post(post.id, db_session, other)

    assert result.like_count == 0
    assert result.liked_by_me is False


# AC-037: liking the same post twice only counts the like once.
def test_ac037_like_post_twice_counts_once(db_session: Session) -> None:
    owner = _make_member(db_session)
    liker = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Double tap."), db_session, owner)

    like_post(post.id, db_session, liker)
    result = like_post(post.id, db_session, liker)

    assert result.like_count == 1
    assert result.liked_by_me is True
    likes = db_session.scalars(
        select(Like).where(Like.user_id == liker.id, Like.post_id == post.id)
    ).all()
    assert len(likes) == 1


# AC-024: a logged-out visitor can read a post, with its like count and `likedByMe`
# reported as false since there is no caller to have liked it.
def test_ac024_get_post_is_public_to_a_logged_out_visitor(db_session: Session) -> None:
    owner = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Readable by anyone."), db_session, owner)

    result = get_post(post.id, db_session, None)

    assert result.content == "Readable by anyone."
    assert result.like_count == 0
    assert result.liked_by_me is False


# AC-025: a logged-out visitor (no credentials) is refused before any like, reply or
# report write runs, since every action endpoint depends on `current_user`.
def test_ac025_current_user_rejects_a_logged_out_visitor(db_session: Session) -> None:
    with pytest.raises(HTTPException) as excinfo:
        current_user(None, db_session)

    assert excinfo.value.status_code == 401
