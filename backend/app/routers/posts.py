"""Posts (US-007): publishing a short plain-text thought.

POST /posts requires a signed-in member (`current_user`). AC-018 and AC-019's checks
(the ~500 character limit, the empty-text rejection) run in the route body, not as a
Field constraint, so each is reported with its own message and a 400 (schemas.py's
`PostCreateRequest` docstring).
"""

from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import _now, current_user
from app.database import get_db
from app.errors import (
    EMPTY_POST_TEXT,
    NOT_SIGNED_IN,
    POST_DELETE_NOT_PERMITTED,
    POST_EDIT_NOT_PERMITTED,
    POST_NOT_FOUND,
    POST_TEXT_TOO_LONG,
)
from app.models import Follow, Post, User
from app.schemas import (
    DeletePostResponse,
    HomeFeedResponse,
    PostCreateRequest,
    PostEditRequest,
    PostRead,
)

router = APIRouter(prefix="/posts", tags=["Posts"])
feed_router = APIRouter(prefix="/feed", tags=["Posts"])

DbSession = Annotated[Session, Depends(get_db)]

MAX_POST_LENGTH = 500


def validate_post_text(text: str) -> str:
    """AC-018, AC-019: the text must be non-empty, once whitespace is trimmed, and no
    longer than `MAX_POST_LENGTH`. Raises the matching `ApiError` otherwise.
    """
    stripped = text.strip()
    if not stripped:
        raise HTTPException(EMPTY_POST_TEXT.status_code, EMPTY_POST_TEXT.detail)
    if len(stripped) > MAX_POST_LENGTH:
        raise HTTPException(POST_TEXT_TOO_LONG.status_code, POST_TEXT_TOO_LONG.detail)
    return stripped


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    responses={
        EMPTY_POST_TEXT.status_code: {
            "description": f"{EMPTY_POST_TEXT.detail} / {POST_TEXT_TOO_LONG.detail}"
        },
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
    },
)
def create_post(
    body: PostCreateRequest,
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> PostRead:
    """AC-017, AC-018, AC-019: publishes `current`'s post."""
    content = validate_post_text(body.text)
    post = Post(id=str(uuid4()), user_id=current.id, content=content, created_at=_now())
    db.add(post)
    db.commit()
    db.refresh(post)
    return PostRead.model_validate(post)


@router.get(
    "/{post_id}",
    responses={POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail}},
)
def get_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
) -> PostRead:
    """AC-017: the post `post_id`, public to signed-in members and visitors alike."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    return PostRead.model_validate(post)


@router.patch(
    "/{post_id}",
    responses={
        EMPTY_POST_TEXT.status_code: {
            "description": f"{EMPTY_POST_TEXT.detail} / {POST_TEXT_TOO_LONG.detail}"
        },
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        POST_EDIT_NOT_PERMITTED.status_code: {"description": POST_EDIT_NOT_PERMITTED.detail},
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def edit_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    body: PostEditRequest,
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> PostRead:
    """AC-020, AC-021, NFR-006: owner-only edit, marks the post as edited."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    if post.user_id != current.id:
        raise HTTPException(POST_EDIT_NOT_PERMITTED.status_code, POST_EDIT_NOT_PERMITTED.detail)
    content = validate_post_text(body.text)
    post.content = content
    post.edited = True
    db.commit()
    db.refresh(post)
    return PostRead.model_validate(post)


@router.delete(
    "/{post_id}",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        POST_DELETE_NOT_PERMITTED.status_code: {"description": POST_DELETE_NOT_PERMITTED.detail},
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def delete_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> DeletePostResponse:
    """AC-022, AC-023, NFR-006: owner-only delete, removed from every feed."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    if post.user_id != current.id:
        raise HTTPException(POST_DELETE_NOT_PERMITTED.status_code, POST_DELETE_NOT_PERMITTED.detail)
    db.delete(post)
    db.commit()
    return DeletePostResponse()


@feed_router.get(
    "/home",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def get_home_feed(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> HomeFeedResponse:
    """AC-026: `current`'s home feed -- the posts of every member they follow, newest
    first, so a member's future posts appear here as soon as `current` follows them."""
    followed_ids = select(Follow.followed_id).where(Follow.follower_id == current.id)
    total = (
        db.scalar(select(func.count()).select_from(Post).where(Post.user_id.in_(followed_ids))) or 0
    )
    posts = db.scalars(
        select(Post)
        .where(Post.user_id.in_(followed_ids))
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
