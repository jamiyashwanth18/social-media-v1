"""Unit tests for US-019's logic: reporting a post."""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.models import Report
from app.routers.posts import create_post, report_post
from app.schemas import PostCreateRequest, ReportPostRequest


def _make_member(db_session: Session):
    """Creates a member with a unique email and returns it."""
    email = f"member-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


# AC-045: a signed-in member reports a post with a reason; it is recorded and the
# response confirms submission.
def test_ac045_report_post_with_reason_is_recorded(db_session: Session) -> None:
    owner = _make_member(db_session)
    reporter = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Reported content."), db_session, owner)

    result = report_post(
        post.id, ReportPostRequest(reason="Contains hate speech"), db_session, reporter
    )

    assert result.post_id == post.id
    assert result.reporter_username == reporter.username
    assert result.reason == "Contains hate speech"
    assert result.created_at is not None
    rows = db_session.scalars(
        select(Report).where(Report.user_id == reporter.id, Report.post_id == post.id)
    ).all()
    assert len(rows) == 1


# AC-045: the reason is optional; a report with no reason is still recorded.
def test_ac045_report_post_without_reason_is_recorded(db_session: Session) -> None:
    owner = _make_member(db_session)
    reporter = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Reported content."), db_session, owner)

    result = report_post(post.id, ReportPostRequest(), db_session, reporter)

    assert result.reason is None
    rows = db_session.scalars(
        select(Report).where(Report.user_id == reporter.id, Report.post_id == post.id)
    ).all()
    assert len(rows) == 1
    assert rows[0].reason is None


# AC-045: reporting a post that does not exist is reported as not found and no report
# is recorded.
def test_ac045_report_post_raises_post_not_found_for_an_unknown_id(db_session: Session) -> None:
    reporter = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        report_post(
            str(uuid4()), ReportPostRequest(reason="Rule-breaking content"), db_session, reporter
        )

    assert excinfo.value.status_code == 404


# AC-046: reporting the same post twice by the same reporter does not duplicate the
# report in the moderation queue.
def test_ac046_report_post_twice_does_not_duplicate(db_session: Session) -> None:
    owner = _make_member(db_session)
    reporter = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Reported content."), db_session, owner)

    first = report_post(
        post.id, ReportPostRequest(reason="Contains hate speech"), db_session, reporter
    )
    second = report_post(
        post.id, ReportPostRequest(reason="Contains hate speech again"), db_session, reporter
    )

    assert second.id == first.id
    assert second.reason == "Contains hate speech"
    rows = db_session.scalars(
        select(Report).where(Report.user_id == reporter.id, Report.post_id == post.id)
    ).all()
    assert len(rows) == 1
