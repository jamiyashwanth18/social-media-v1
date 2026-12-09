"""Moderation queue (US-019, US-020): the recorded reports, newest first.

GET /moderation/reports requires a signed-in member (`current_user`). US-020,
AC-048 and NFR-006 restrict it to an admin or moderator; a regular member's role is
neither, so the handler refuses them with MODERATION_ACCESS_FORBIDDEN.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, MODERATOR_ROLE, _now, current_user
from app.database import get_db
from app.errors import (
    MODERATION_ACCESS_FORBIDDEN,
    NOT_SIGNED_IN,
    POST_NOT_FOUND,
    USER_NOT_FOUND,
)
from app.models import Post, Report, User, UserSession
from app.schemas import (
    ModerationReportRead,
    ModerationReportsResponse,
    RemoveReportedPostResponse,
    SuspendAccountResponse,
)

_MODERATION_ROLES = (ADMIN_ROLE, MODERATOR_ROLE)

router = APIRouter(prefix="/moderation", tags=["Moderation"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get(
    "/reports",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        MODERATION_ACCESS_FORBIDDEN.status_code: {
            "description": MODERATION_ACCESS_FORBIDDEN.detail
        },
    },
)
def list_reports(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> ModerationReportsResponse:
    """AC-045, AC-046, AC-047, AC-048: every recorded report, newest first, one per
    reporter/post pair, with the reported post's content, reporter and reason. Refused
    with MODERATION_ACCESS_FORBIDDEN when the signed-in member is neither an admin nor
    a moderator (NFR-006).
    """
    if current.role not in _MODERATION_ROLES:
        raise HTTPException(
            MODERATION_ACCESS_FORBIDDEN.status_code, MODERATION_ACCESS_FORBIDDEN.detail
        )
    rows = (
        db.query(Report, User.username, Post.content)
        .join(User, User.id == Report.user_id)
        .join(Post, Post.id == Report.post_id)
        .order_by(Report.created_at.desc())
        .all()
    )
    reports = [
        ModerationReportRead(
            id=report.id,
            post_id=report.post_id,
            post_content=content,
            reporter_username=username,
            reason=report.reason,
            created_at=report.created_at,
            resolved=report.resolved,
        )
        for report, username, content in rows
    ]
    return ModerationReportsResponse(reports=reports)


@router.post(
    "/posts/{post_id}/remove",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        MODERATION_ACCESS_FORBIDDEN.status_code: {
            "description": MODERATION_ACCESS_FORBIDDEN.detail
        },
        POST_NOT_FOUND.status_code: {"description": POST_NOT_FOUND.detail},
    },
)
def remove_reported_post(
    post_id: Annotated[str, Path()],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> RemoveReportedPostResponse:
    """AC-049: removes the reported post so it no longer appears on profiles, feeds,
    the explore timeline or search results, and marks its report resolved. Refused
    with MODERATION_ACCESS_FORBIDDEN when the signed-in member is neither an admin nor
    a moderator (NFR-006).
    """
    if current.role not in _MODERATION_ROLES:
        raise HTTPException(
            MODERATION_ACCESS_FORBIDDEN.status_code, MODERATION_ACCESS_FORBIDDEN.detail
        )
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(POST_NOT_FOUND.status_code, POST_NOT_FOUND.detail)
    post.removed = True
    db.query(Report).filter(Report.post_id == post_id).update({"resolved": True})
    db.commit()
    return RemoveReportedPostResponse(removed=True, resolved=True)


@router.post(
    "/users/{user_id}/suspend",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        MODERATION_ACCESS_FORBIDDEN.status_code: {
            "description": MODERATION_ACCESS_FORBIDDEN.detail
        },
        USER_NOT_FOUND.status_code: {"description": USER_NOT_FOUND.detail},
    },
)
def suspend_user(
    user_id: Annotated[str, Path()],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> SuspendAccountResponse:
    """US-022, AC-050: suspends the target member's account, ending their active
    sessions and blocking sign-in and posting until the suspension is lifted. Refused
    with MODERATION_ACCESS_FORBIDDEN when the signed-in member is neither an admin nor
    a moderator (NFR-006).
    """
    if current.role not in _MODERATION_ROLES:
        raise HTTPException(
            MODERATION_ACCESS_FORBIDDEN.status_code, MODERATION_ACCESS_FORBIDDEN.detail
        )
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(USER_NOT_FOUND.status_code, USER_NOT_FOUND.detail)
    target.suspended = True
    now = _now()
    db.query(UserSession).filter(
        UserSession.user_id == user_id, UserSession.revoked_at.is_(None)
    ).update({"revoked_at": now})
    db.commit()
    return SuspendAccountResponse(id=user_id, suspended=True)
