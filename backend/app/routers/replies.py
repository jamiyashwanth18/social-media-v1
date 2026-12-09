"""Replies (US-017): deleting a reply you wrote.

DELETE /replies/{id} requires a signed-in member (`current_user`) and is owner-only
(AC-040, AC-041, NFR-006). The route is a stub: no logic, no database call yet.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOT_SIGNED_IN, REPLY_DELETE_NOT_PERMITTED, REPLY_NOT_FOUND
from app.models import Reply, User
from app.schemas import DeleteReplyResponse

router = APIRouter(prefix="/replies", tags=["Replies"])

DbSession = Annotated[Session, Depends(get_db)]


@router.delete(
    "/{reply_id}",
    responses={
        NOT_SIGNED_IN.status_code: {"description": NOT_SIGNED_IN.detail},
        REPLY_DELETE_NOT_PERMITTED.status_code: {"description": REPLY_DELETE_NOT_PERMITTED.detail},
        REPLY_NOT_FOUND.status_code: {"description": REPLY_NOT_FOUND.detail},
    },
)
def delete_reply(
    reply_id: Annotated[str, Path(min_length=1, max_length=36)],
    db: DbSession,
    current: Annotated[User, Depends(current_user)],
) -> DeleteReplyResponse:
    """AC-040, AC-041, NFR-006: owner-only delete of `reply_id`."""
    reply = db.get(Reply, reply_id)
    if reply is None:
        raise HTTPException(REPLY_NOT_FOUND.status_code, REPLY_NOT_FOUND.detail)
    if reply.user_id != current.id:
        raise HTTPException(
            REPLY_DELETE_NOT_PERMITTED.status_code, REPLY_DELETE_NOT_PERMITTED.detail
        )
    db.delete(reply)
    db.commit()
    return DeleteReplyResponse()
