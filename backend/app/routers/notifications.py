"""In-app notifications (US-018): a signed-in member sees a notification when another
member follows them (AC-042), or likes or replies to one of their posts (AC-043), and
can mark their notifications as read, which updates the unread count (AC-044).

`create_notification` is the one place a notification row is inserted: the follow,
like and reply routes (routers/users.py, routers/posts.py) call it right after they
record the underlying event, so every notification type is created the same way.
"""

from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.auth import _now, current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN
from app.models import Notification, User
from app.schemas import MarkNotificationsReadResponse, NotificationRead, NotificationsResponse

router = APIRouter(prefix="/notifications", tags=["Notifications"])

DbSession = Annotated[Session, Depends(get_db)]


def create_notification(
    db: Session,
    *,
    recipient_id: str,
    actor_id: str,
    type: str,
    post_id: str | None = None,
) -> None:
    """Records a notification for `recipient_id` about `actor_id`'s `type` activity
    (AC-042, AC-043). A member is never notified about their own activity, so this is
    a no-op when `recipient_id` and `actor_id` are the same member.
    """
    if recipient_id == actor_id:
        return
    db.add(
        Notification(
            id=str(uuid4()),
            recipient_id=recipient_id,
            actor_id=actor_id,
            type=type,
            post_id=post_id,
            read=False,
            created_at=_now(),
        )
    )
    db.commit()


def _unread_count(db: Session, recipient_id: str) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.recipient_id == recipient_id, Notification.read.is_(False))
        )
        or 0
    )


@router.get(
    "",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def list_notifications(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> NotificationsResponse:
    """AC-042, AC-043, AC-044: `current`'s notifications, newest first, with the
    unread count."""
    rows = (
        db.query(Notification, User.username)
        .join(User, User.id == Notification.actor_id)
        .filter(Notification.recipient_id == current.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    notifications = [
        NotificationRead(
            id=notification.id,
            type=notification.type,
            actor_username=actor_username,
            post_id=notification.post_id,
            read=notification.read,
            created_at=notification.created_at,
        )
        for notification, actor_username in rows
    ]
    return NotificationsResponse(
        notifications=notifications, unread_count=_unread_count(db, current.id)
    )


@router.post(
    "/read",
    responses={NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail}},
)
def mark_notifications_read(
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> MarkNotificationsReadResponse:
    """AC-044: marks every one of `current`'s unread notifications as read."""
    db.execute(
        update(Notification)
        .where(Notification.recipient_id == current.id, Notification.read.is_(False))
        .values(read=True)
    )
    db.commit()
    return MarkNotificationsReadResponse(
        marked_read=True, unread_count=_unread_count(db, current.id)
    )
