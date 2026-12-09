"""Public member profiles (US-004, US-005): username, display name, bio,
follower/following counts, and a member's posts, paginated. Both endpoints are public:
no `Depends(current_user)`, so a logged-out visitor sees the same data a signed-in
member does (AC-012).

Follower/following counts are recomputed from the `follows` table on every request, so
a follow or unfollow is reflected the next time the profile is loaded (AC-013, AC-014).
"""

from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.auth import _now, current_user, find_user_by_username
from app.database import get_db
from app.errors import NOT_FOLLOWING, NOT_SIGNED_IN, SELF_FOLLOW_NOT_ALLOWED, USER_NOT_FOUND
from app.models import Follow, Like, Notification, Post, Reply, Report, User, UserSession
from app.routers.notifications import create_notification
from app.schemas import (
    DeleteAccountResponse,
    EditProfileRequest,
    FollowResponse,
    PostRead,
    ProfilePostsResponse,
    ProfileResponse,
)

router = APIRouter(prefix="/users", tags=["Users"])
account_router = APIRouter(prefix="/account", tags=["Users"])

DbSession = Annotated[Session, Depends(get_db)]
Username = Annotated[str, Path(min_length=1, max_length=50)]


def _find_profile(db: Session, username: str) -> User:
    """The member named by `username`, or a 404 when no account has it (AC-011)."""
    user = find_user_by_username(db, username)
    if user is None:
        raise HTTPException(USER_NOT_FOUND.status_code, USER_NOT_FOUND.detail)
    return user


@router.get(
    "/{username}",
    responses={USER_NOT_FOUND.status_code: {"description": USER_NOT_FOUND.detail}},
)
def get_profile(username: Username, db: DbSession) -> ProfileResponse:
    """AC-011, AC-012: the public profile for `username`. Follower/following counts
    are recomputed from the `follows` table on every call (AC-013, AC-014)."""
    user = _find_profile(db, username)
    followers_count = (
        db.scalar(select(func.count()).select_from(Follow).where(Follow.followed_id == user.id))
        or 0
    )
    following_count = (
        db.scalar(select(func.count()).select_from(Follow).where(Follow.follower_id == user.id))
        or 0
    )
    return ProfileResponse(
        username=user.username,
        display_name=user.display_name,
        bio=user.bio,
        followers_count=followers_count,
        following_count=following_count,
    )


@router.post(
    "/{user_id}/follow",
    responses={
        USER_NOT_FOUND.status_code: {"description": USER_NOT_FOUND.detail},
        SELF_FOLLOW_NOT_ALLOWED.status_code: {"description": SELF_FOLLOW_NOT_ALLOWED.detail},
    },
)
def follow_user(
    user_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> FollowResponse:
    """AC-026: `current` follows the member named by `user_id`, if not already.
    AC-027: following one's own profile is rejected rather than silently accepted."""
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(USER_NOT_FOUND.status_code, USER_NOT_FOUND.detail)
    if target.id == current.id:
        raise HTTPException(SELF_FOLLOW_NOT_ALLOWED.status_code, SELF_FOLLOW_NOT_ALLOWED.detail)
    existing = db.scalars(
        select(Follow).where(Follow.follower_id == current.id, Follow.followed_id == target.id)
    ).first()
    if existing is None:
        db.add(
            Follow(
                id=str(uuid4()),
                follower_id=current.id,
                followed_id=target.id,
                created_at=_now(),
            )
        )
        db.commit()
        create_notification(db, recipient_id=target.id, actor_id=current.id, type="follow")
    return FollowResponse(following=True)


@router.delete(
    "/{user_id}/follow",
    responses={
        USER_NOT_FOUND.status_code: {"description": USER_NOT_FOUND.detail},
        NOT_FOLLOWING.status_code: {"description": NOT_FOLLOWING.detail},
    },
)
def unfollow_user(
    user_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> FollowResponse:
    """AC-028: `current` unfollows the member named by `user_id`. AC-028 also rejects
    the call when `current` was not already following them, rather than silently
    succeeding."""
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(USER_NOT_FOUND.status_code, USER_NOT_FOUND.detail)
    existing = db.scalars(
        select(Follow).where(Follow.follower_id == current.id, Follow.followed_id == target.id)
    ).first()
    if existing is None:
        raise HTTPException(NOT_FOLLOWING.status_code, NOT_FOLLOWING.detail)
    db.delete(existing)
    db.commit()
    return FollowResponse(following=False)


@router.get(
    "/{username}/posts",
    responses={USER_NOT_FOUND.status_code: {"description": USER_NOT_FOUND.detail}},
)
def get_profile_posts(
    username: Username,
    db: DbSession,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> ProfilePostsResponse:
    """AC-011, AC-012: `username`'s posts, newest first, paginated. AC-049: a post an
    admin/moderator has removed no longer appears here."""
    user = _find_profile(db, username)
    total = (
        db.scalar(
            select(func.count())
            .select_from(Post)
            .where(Post.user_id == user.id, Post.removed.is_(False))
        )
        or 0
    )
    posts = db.scalars(
        select(Post)
        .where(Post.user_id == user.id, Post.removed.is_(False))
        .order_by(Post.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return ProfilePostsResponse(
        posts=[PostRead.model_validate(post) for post in posts],
        page=page,
        page_size=page_size,
        total=total,
    )


@account_router.delete(
    "",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def delete_account(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> DeleteAccountResponse:
    """AC-008, AC-009, NFR-004, NFR-007: permanently deletes `current`'s account and
    data and ends every active session, including one opened on another device
    (NFR-004). Posts, replies, likes, reports, notifications and follow relationships
    are removed, both `current`'s own and any that reference a post of `current`'s
    (so no row is left pointing at a post about to be deleted). Once `current` is
    deleted, `find_user` (app/auth.py) no longer finds it by email, so a later
    sign-in with the old credentials fails (AC-009)."""
    own_post_ids = select(Post.id).where(Post.user_id == current.id)
    # Deleted outright, not merely revoked: `users.id` (and `posts.id`) are foreign
    # keys on these tables, so a row left behind would block deleting the account (or
    # its posts), and removing the row ends/erases it just as surely as revoking would.
    db.execute(
        delete(Notification).where(
            (Notification.recipient_id == current.id)
            | (Notification.actor_id == current.id)
            | (Notification.post_id.in_(own_post_ids))
        )
    )
    db.execute(delete(Like).where((Like.user_id == current.id) | (Like.post_id.in_(own_post_ids))))
    db.execute(
        delete(Report).where((Report.user_id == current.id) | (Report.post_id.in_(own_post_ids)))
    )
    db.execute(
        delete(Reply).where((Reply.user_id == current.id) | (Reply.post_id.in_(own_post_ids)))
    )
    db.execute(delete(UserSession).where(UserSession.user_id == current.id))
    db.execute(
        delete(Follow).where(
            (Follow.follower_id == current.id) | (Follow.followed_id == current.id)
        )
    )
    db.execute(delete(Post).where(Post.user_id == current.id))
    db.delete(current)
    db.commit()
    return DeleteAccountResponse(deleted=True)


@account_router.patch(
    "/profile",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def edit_profile(
    body: EditProfileRequest,
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> ProfileResponse:
    """AC-015: updates `current`'s display name and bio. AC-016's bio-length check
    already ran, in `EditProfileRequest` (schemas.py), before this body runs."""
    current.display_name = body.display_name
    current.bio = body.bio
    db.commit()
    db.refresh(current)
    followers_count = (
        db.scalar(select(func.count()).select_from(Follow).where(Follow.followed_id == current.id))
        or 0
    )
    following_count = (
        db.scalar(select(func.count()).select_from(Follow).where(Follow.follower_id == current.id))
        or 0
    )
    return ProfileResponse(
        username=current.username,
        display_name=current.display_name,
        bio=current.bio,
        followers_count=followers_count,
        following_count=following_count,
    )
