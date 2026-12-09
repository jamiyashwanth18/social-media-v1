"""Unit tests for US-019's logic (reporting a post) and US-020's logic (the
moderation report queue).
"""

import secrets
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import ADMIN_ROLE, MODERATOR_ROLE, USER_ROLE, ensure_user, find_user
from app.models import Post, Report
from app.routers.moderation import list_reports, remove_reported_post
from app.routers.posts import create_post, get_post, report_post
from app.schemas import PostCreateRequest, ReportPostRequest


def _make_member(db_session: Session, role: str = USER_ROLE):
    """Creates a member with a unique email and the given role, and returns it."""
    email = f"member-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=role)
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


# AC-047: an admin opening the moderation queue sees the reported content, who
# reported it, and the reason given.
def test_ac047_admin_sees_reported_content_reporter_and_reason(db_session: Session) -> None:
    admin = _make_member(db_session, role=ADMIN_ROLE)
    owner = _make_member(db_session)
    reporter = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Buy cheap watches now!!!"), db_session, owner)
    report_post(post.id, ReportPostRequest(reason="Spam advertising"), db_session, reporter)

    result = list_reports(db_session, admin)

    matching = [r for r in result.reports if r.post_id == post.id]
    assert len(matching) == 1
    entry = matching[0]
    assert entry.post_content == "Buy cheap watches now!!!"
    assert entry.reporter_username == reporter.username
    assert entry.reason == "Spam advertising"


# AC-047: a moderator, not only an admin, can open the moderation queue.
def test_ac047_moderator_can_also_open_the_queue(db_session: Session) -> None:
    moderator = _make_member(db_session, role=MODERATOR_ROLE)

    result = list_reports(db_session, moderator)

    assert result.reports is not None


# AC-048, NFR-006: a regular member is refused access to the moderation queue.
def test_ac048_regular_member_is_refused_the_queue(db_session: Session) -> None:
    member = _make_member(db_session)

    with pytest.raises(HTTPException) as excinfo:
        list_reports(db_session, member)

    assert excinfo.value.status_code == 403


# AC-049: an admin removes a reported post; it disappears from GET /posts/{id} and its
# report is marked resolved.
def test_ac049_admin_removes_reported_post_and_resolves_report(db_session: Session) -> None:
    admin = _make_member(db_session, role=ADMIN_ROLE)
    owner = _make_member(db_session)
    reporter = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Spam content here"), db_session, owner)
    report_post(post.id, ReportPostRequest(reason="spam"), db_session, reporter)

    result = remove_reported_post(post.id, db_session, admin)

    assert result.removed is True
    assert result.resolved is True
    stored_post = db_session.get(Post, post.id)
    assert stored_post is not None
    assert stored_post.removed is True
    report = db_session.scalars(
        select(Report).where(Report.user_id == reporter.id, Report.post_id == post.id)
    ).first()
    assert report is not None
    assert report.resolved is True
    with pytest.raises(HTTPException) as excinfo:
        get_post(post.id, db_session, None)
    assert excinfo.value.status_code == 404


# AC-049: a moderator, not only an admin, can remove a reported post.
def test_ac049_moderator_can_also_remove_reported_post(db_session: Session) -> None:
    moderator = _make_member(db_session, role=MODERATOR_ROLE)
    owner = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Banned content here"), db_session, owner)

    result = remove_reported_post(post.id, db_session, moderator)

    assert result.removed is True
    stored_post = db_session.get(Post, post.id)
    assert stored_post is not None
    assert stored_post.removed is True


# AC-049, NFR-006: a regular member is refused when attempting to remove a post, and
# nothing changes.
def test_ac049_regular_member_cannot_remove_a_post(db_session: Session) -> None:
    member = _make_member(db_session)
    owner = _make_member(db_session)
    post = create_post(PostCreateRequest(text="Content under dispute"), db_session, owner)

    with pytest.raises(HTTPException) as excinfo:
        remove_reported_post(post.id, db_session, member)

    assert excinfo.value.status_code == 403
    stored_post = db_session.get(Post, post.id)
    assert stored_post is not None
    assert stored_post.removed is False


# AC-049: removing a post that does not exist is reported as not found.
def test_ac049_remove_unknown_post_is_not_found(db_session: Session) -> None:
    admin = _make_member(db_session, role=ADMIN_ROLE)

    with pytest.raises(HTTPException) as excinfo:
        remove_reported_post(str(uuid4()), db_session, admin)

    assert excinfo.value.status_code == 404
