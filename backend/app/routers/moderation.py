"""Moderation queue (US-019): the recorded reports, newest first.

GET /moderation/reports requires a signed-in member (`current_user`): there is no
work item of this story restricting it to a moderator or admin role (that belongs to
US-020, not this one), so any signed-in member can see the queue AC-046 keeps
deduplicated.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import Report, User
from app.schemas import ModerationReportsResponse, ReportPostResponse

router = APIRouter(prefix="/moderation", tags=["Moderation"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get(
    "/reports",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def list_reports(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> ModerationReportsResponse:
    """AC-045, AC-046: every recorded report, newest first, one per reporter/post pair."""
    rows = (
        db.query(Report, User.username)
        .join(User, User.id == Report.user_id)
        .order_by(Report.created_at.desc())
        .all()
    )
    reports = [
        ReportPostResponse(
            id=report.id,
            post_id=report.post_id,
            reporter_username=username,
            reason=report.reason,
            created_at=report.created_at,
        )
        for report, username in rows
    ]
    return ModerationReportsResponse(reports=reports)
