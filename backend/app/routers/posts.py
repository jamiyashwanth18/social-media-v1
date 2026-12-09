"""Posts (US-007): publishing a short plain-text thought.

POST /posts requires a signed-in member (`current_user`). AC-018 and AC-019's checks
(the ~500 character limit, the empty-text rejection) run in the route body, not as a
Field constraint, so each is reported with its own message and a 400 (schemas.py's
`PostCreateRequest` docstring).
"""

from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import _now, current_user, current_user_optional
from app.database import get_db
from app.errors import (
    EMPTY_POST_TEXT,
    EMPTY_REPLY_TEXT,
    NOT_SIGNED_IN,
    POST_DELETE_NOT_PERMITTED,
    POST_EDIT_NOT_PERMITTED,
    POST_NOT_FOUND,
    POST_TEXT_TOO_LONG,
    REPLY_TEXT_TOO_LONG,
)
from app.models import Like, Post, Reply, Report, User
from app.routers.notifications import create_notification
from app.schemas import (
    DeletePostResponse,
    PostCreateRequest,
    PostEditRequest,
    PostRead,
    RepliesResponse,
    ReplyCreateRequest,
    ReplyRead,
    ReportPostRequest,
    ReportPostResponse,
)

router = APIRouter(prefix="/posts", tags=["Posts"])

DbSession = Annotated[Session, Depends(get_db)]

MAX_POST_LENGTH = 500
MAX_REPLY_LENGTH = 300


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


def validate_reply_text(text: str) -> str:
    """AC-039: the reply text must be non-empty, once whitespace is trimmed, and no
    longer than `MAX_REPLY_LENGTH`. Raises the matching `ApiError` otherwise.
    """
    stripped = text.strip()
    if not stripped:
        raise HTTPException(EMPTY_REPLY_TEXT.status_code, EMPTY_REPLY_TEXT.detail)
    if len(stripped) > MAX_REPLY_LENGTH:
        raise HTTPException(REPLY_TEXT_TOO_LONG.status_code, REPLY_TEXT_TOO_LONG.detail)
    return stripped


def _post_read(db: Session, post: Post, viewer_id: str | None) -> PostRead:
    """AC-035, AC-036: counts `post`'s likes fresh from the `likes` table, and whether
    `viewer_id` (the caller's id, or `None` for a logged-out visitor) is one of them.
    """
    like_count = (
        db.scalar(select(func.count()).select_from(Like).where(Like.post_id == post.id)) or 0
    )
    liked_by_me = viewer_id is not None and (
        db.scalars(select(Like).where(Like.user_id == viewer_id, Like.post_id == post.id)).first()
        is not None
    )
    return PostRead(
        id=post.id,
        content=post.content,
        created_at=post.created_at,
        edited=post.edited,
        like_count=like_count,
        liked_by_me=liked_by_me,
    )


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
    return _post_read(db, post, current.id)


@router.get(
    "/{post_id}",
    responses={POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail}},
)
def get_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User | None, Depends(current_user_optional)],
) -> PostRead:
    """AC-017: the post `post_id`, public to signed-in members and visitors alike.
    AC-049: a post an admin/moderator has removed is reported as not found."""
    post = db.get(Post, post_id)
    if post is None or post.removed:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    return _post_read(db, post, current.id if current else None)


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
    return _post_read(db, post, current.id)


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


@router.post(
    "/{post_id}/replies",
    status_code=status.HTTP_201_CREATED,
    responses={
        EMPTY_REPLY_TEXT.status_code: {
            "description": f"{EMPTY_REPLY_TEXT.detail} / {REPLY_TEXT_TOO_LONG.detail}"
        },
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def create_reply(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    body: ReplyCreateRequest,
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> ReplyRead:
    """AC-038, AC-039: replies to `post_id` as `current`, who must be signed in."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    content = validate_reply_text(body.text)
    reply = Reply(
        id=str(uuid4()), post_id=post_id, user_id=current.id, content=content, created_at=_now()
    )
    db.add(reply)
    db.commit()
    db.refresh(reply)
    create_notification(
        db, recipient_id=post.user_id, actor_id=current.id, type="reply", post_id=post.id
    )
    return ReplyRead(
        id=reply.id,
        post_id=reply.post_id,
        username=current.username,
        content=reply.content,
        created_at=reply.created_at,
    )


@router.get(
    "/{post_id}/replies",
    responses={POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail}},
)
def list_replies(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
) -> RepliesResponse:
    """AC-038, US-010: `post_id`'s replies, newest first, public to anyone."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    rows = (
        db.query(Reply, User.username)
        .join(User, User.id == Reply.user_id)
        .filter(Reply.post_id == post_id)
        .order_by(Reply.created_at.desc())
        .all()
    )
    replies = [
        ReplyRead(
            id=reply.id,
            post_id=reply.post_id,
            username=username,
            content=reply.content,
            created_at=reply.created_at,
        )
        for reply, username in rows
    ]
    return RepliesResponse(replies=replies)


@router.post(
    "/{post_id}/like",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def like_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> PostRead:
    """AC-035, AC-037: records `current`'s like of `post_id`, idempotent per member --
    liking the same post twice only counts once."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    existing = db.scalars(
        select(Like).where(Like.user_id == current.id, Like.post_id == post.id)
    ).first()
    if existing is None:
        db.add(Like(id=str(uuid4()), user_id=current.id, post_id=post.id, created_at=_now()))
        db.commit()
        create_notification(
            db, recipient_id=post.user_id, actor_id=current.id, type="like", post_id=post.id
        )
    return _post_read(db, post, current.id)


@router.post(
    "/{post_id}/report",
    status_code=status.HTTP_201_CREATED,
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def report_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    body: ReportPostRequest,
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> ReportPostResponse:
    """AC-045, AC-046: records `current`'s report of `post_id`, deduplicated per
    reporter, and adds it to the moderation queue."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    reason = body.reason.strip() if body.reason else None
    reason = reason or None
    existing = db.scalars(
        select(Report).where(Report.user_id == current.id, Report.post_id == post.id)
    ).first()
    if existing is None:
        existing = Report(
            id=str(uuid4()),
            user_id=current.id,
            post_id=post.id,
            reason=reason,
            created_at=_now(),
        )
        db.add(existing)
        db.commit()
        db.refresh(existing)
    return ReportPostResponse(
        id=existing.id,
        post_id=existing.post_id,
        reporter_username=current.username,
        reason=existing.reason,
        created_at=existing.created_at,
    )


@router.delete(
    "/{post_id}/like",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def unlike_post(
    post_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> PostRead:
    """AC-036: removes `current`'s like from `post_id`, if one exists."""
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    existing = db.scalars(
        select(Like).where(Like.user_id == current.id, Like.post_id == post.id)
    ).first()
    if existing is not None:
        db.delete(existing)
        db.commit()
    return _post_read(db, post, current.id)
