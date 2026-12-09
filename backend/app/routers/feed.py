"""Home feed (US-013): a signed-in member's recent posts from the members they follow.

GET /feed/home requires a signed-in member (`current_user`). The posts of every member
`current` follows, newest first, paginated (AC-029, AC-031): an empty list when `current`
follows nobody, or when those they follow have not posted (AC-030).
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import Follow, Post, User
from app.schemas import ExploreFeedResponse, HomeFeedResponse, PostRead

router = APIRouter(prefix="/feed", tags=["Feed"])

DbSession = Annotated[Session, Depends(get_db)]

PAGE_SIZE = 20


@router.get(
    "/home",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def get_home_feed(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = PAGE_SIZE,
) -> HomeFeedResponse:
    """AC-029, AC-030, AC-031: `current`'s home feed -- the posts of every member they
    follow, newest first, 20 per page, so a new follow's future posts appear here and an
    empty feed is reported rather than raised."""
    followed_ids = select(Follow.followed_id).where(Follow.follower_id == current.id)
    total = (
        db.scalar(
            select(func.count())
            .select_from(Post)
            .where(Post.user_id.in_(followed_ids), Post.removed.is_(False))
        )
        or 0
    )
    posts = db.scalars(
        select(Post)
        .where(Post.user_id.in_(followed_ids), Post.removed.is_(False))
        .order_by(Post.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return HomeFeedResponse(
        posts=[PostRead.model_validate(post) for post in posts],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.get("/explore")
def get_explore_feed(
    db: DbSession,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = PAGE_SIZE,
) -> ExploreFeedResponse:
    """AC-032, AC-033, AC-034: the public explore timeline -- recent posts from across the
    service, newest first, 20 per page, open to a logged-out visitor as well as a signed-in
    member (no `current_user` dependency)."""
    total = db.scalar(select(func.count()).select_from(Post).where(Post.removed.is_(False))) or 0
    posts = db.scalars(
        select(Post)
        .where(Post.removed.is_(False))
        .order_by(Post.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return ExploreFeedResponse(
        posts=[PostRead.model_validate(post) for post in posts],
        page=page,
        page_size=page_size,
        total=total,
    )
