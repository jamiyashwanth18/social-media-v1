"""Public member profiles (US-004): username, display name, bio, follower/following
counts, and a member's posts, paginated. Both endpoints are public: no
`Depends(current_user)`, so a logged-out visitor sees the same data a signed-in member
does (AC-012).

Follower/following counts (US-005) have no data source yet in this story: there is no
`follows` table, so both are reported as 0 until US-005 adds one.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import find_user_by_username
from app.database import get_db
from app.errors import USER_NOT_FOUND
from app.models import Post, User
from app.schemas import PostRead, ProfilePostsResponse, ProfileResponse

router = APIRouter(prefix="/users", tags=["Users"])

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
    """AC-011, AC-012: the public profile for `username`."""
    user = _find_profile(db, username)
    return ProfileResponse(
        username=user.username,
        display_name=user.display_name,
        bio=user.bio,
        followers_count=0,
        following_count=0,
    )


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
    """AC-011, AC-012: `username`'s posts, newest first, paginated."""
    user = _find_profile(db, username)
    total = db.scalar(select(func.count()).select_from(Post).where(Post.user_id == user.id)) or 0
    posts = db.scalars(
        select(Post)
        .where(Post.user_id == user.id)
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
