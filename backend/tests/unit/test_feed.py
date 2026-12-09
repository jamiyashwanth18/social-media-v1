"""Unit tests for US-013's logic: the signed-in member's follow-based home feed."""

import secrets
from datetime import datetime, timedelta
from uuid import uuid4

from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user
from app.models import Follow, Post
from app.routers.feed import PAGE_SIZE, get_explore_feed, get_home_feed


def _make_member(db_session: Session):
    """Creates a member with a unique email and returns it."""
    email = f"member-{uuid4().hex[:12]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    db_session.commit()
    user = find_user(db_session, email)
    assert user is not None
    return user


def _follow(db_session: Session, follower_id: str, followed_id: str) -> None:
    db_session.add(
        Follow(
            id=str(uuid4()),
            follower_id=follower_id,
            followed_id=followed_id,
            created_at=datetime.utcnow(),
        )
    )
    db_session.commit()


def _post(db_session: Session, user_id: str, content: str, created_at: datetime) -> Post:
    post = Post(id=str(uuid4()), user_id=user_id, content=content, created_at=created_at)
    db_session.add(post)
    db_session.commit()
    return post


# AC-029: posts of followed members are returned with the most recent first.
def test_ac029_get_home_feed_orders_followed_members_posts_newest_first(
    db_session: Session,
) -> None:
    current = _make_member(db_session)
    alice = _make_member(db_session)
    bob = _make_member(db_session)
    _follow(db_session, current.id, alice.id)
    _follow(db_session, current.id, bob.id)
    now = datetime.utcnow()
    _post(db_session, alice.id, "Morning run done", now - timedelta(minutes=90))
    _post(db_session, bob.id, "Coffee time", now)

    result = get_home_feed(db_session, current)

    assert [post.content for post in result.posts] == ["Coffee time", "Morning run done"]


# AC-029: a post from a member the current user does not follow never appears.
def test_ac029_get_home_feed_excludes_posts_from_members_not_followed(
    db_session: Session,
) -> None:
    current = _make_member(db_session)
    stranger = _make_member(db_session)
    _post(db_session, stranger.id, "Not for you", datetime.utcnow())

    result = get_home_feed(db_session, current)

    assert result.posts == []
    assert result.total == 0


# AC-030: following nobody gives an empty feed, not an error.
def test_ac030_get_home_feed_is_empty_when_following_nobody(db_session: Session) -> None:
    current = _make_member(db_session)

    result = get_home_feed(db_session, current)

    assert result.posts == []
    assert result.total == 0


# AC-030: following someone who has not posted anything also gives an empty feed.
def test_ac030_get_home_feed_is_empty_when_followed_member_has_no_posts(
    db_session: Session,
) -> None:
    current = _make_member(db_session)
    followed = _make_member(db_session)
    _follow(db_session, current.id, followed.id)

    result = get_home_feed(db_session, current)

    assert result.posts == []
    assert result.total == 0


# AC-031: more than 20 posts available returns 20 on the first page, newest first,
# with the total available to tell there is a next page.
def test_ac031_get_home_feed_returns_first_page_of_twenty_when_more_are_available(
    db_session: Session,
) -> None:
    current = _make_member(db_session)
    followed = _make_member(db_session)
    _follow(db_session, current.id, followed.id)
    base = datetime(2026, 12, 9, 11, 36)
    for i in range(1, 26):
        _post(db_session, followed.id, f"Post {i}", base + timedelta(minutes=i - 1))

    result = get_home_feed(db_session, current)

    assert result.page == 1
    assert result.page_size == PAGE_SIZE
    assert result.total == 25
    assert len(result.posts) == 20
    assert [post.content for post in result.posts[:3]] == ["Post 25", "Post 24", "Post 23"]
    assert result.posts[-1].content == "Post 6"


# AC-031: the remaining posts come back on the second page, with no more left after.
def test_ac031_get_home_feed_returns_remaining_posts_on_second_page(
    db_session: Session,
) -> None:
    current = _make_member(db_session)
    followed = _make_member(db_session)
    _follow(db_session, current.id, followed.id)
    base = datetime(2026, 12, 9, 11, 36)
    for i in range(1, 26):
        _post(db_session, followed.id, f"Post {i}", base + timedelta(minutes=i - 1))

    result = get_home_feed(db_session, current, page=2)

    assert result.page == 2
    assert result.total == 25
    assert len(result.posts) == 5
    assert [post.content for post in result.posts] == [
        "Post 5",
        "Post 4",
        "Post 3",
        "Post 2",
        "Post 1",
    ]


# AC-031: exactly 20 posts fit on a single page, with the total matching the page size.
def test_ac031_get_home_feed_fits_exactly_twenty_posts_on_one_page(
    db_session: Session,
) -> None:
    current = _make_member(db_session)
    followed = _make_member(db_session)
    _follow(db_session, current.id, followed.id)
    base = datetime(2026, 12, 9, 11, 41)
    for i in range(1, 21):
        _post(db_session, followed.id, f"Post {i}", base + timedelta(minutes=i - 1))

    result = get_home_feed(db_session, current)

    assert result.total == 20
    assert len(result.posts) == 20
    assert result.page * result.page_size >= result.total


# AC-032: explore orders posts newest-first regardless of who the caller follows.
# Dated far in the future so these posts always rank above any pre-existing seed data.
def test_ac032_get_explore_feed_orders_all_members_posts_newest_first_regardless_of_follows(
    db_session: Session,
) -> None:
    marco = _make_member(db_session)
    elena = _make_member(db_session)
    priya = _make_member(db_session)
    now = datetime(2030, 1, 1, 9, 0)
    _post(db_session, marco.id, "Marco 1", now)
    _post(db_session, elena.id, "Elena 1", now + timedelta(minutes=5))
    _post(db_session, priya.id, "Priya 1", now + timedelta(minutes=10))
    _post(db_session, marco.id, "Marco 2", now + timedelta(minutes=15))
    _post(db_session, elena.id, "Elena 2", now + timedelta(minutes=20))

    result = get_explore_feed(db_session, page=1, page_size=PAGE_SIZE)

    assert [post.content for post in result.posts[:5]] == [
        "Elena 2",
        "Marco 2",
        "Priya 1",
        "Elena 1",
        "Marco 1",
    ]


# AC-034: more than 20 posts available returns 20 on the first page, newest first.
# Dated far in the future so these posts always rank above any pre-existing seed data,
# making the first page consist only of them regardless of what else exists.
def test_ac034_get_explore_feed_returns_first_page_of_twenty_when_more_are_available(
    db_session: Session,
) -> None:
    member = _make_member(db_session)
    base = datetime(2030, 1, 1, 8, 0)
    for i in range(1, 26):
        _post(db_session, member.id, f"Post {i}", base + timedelta(minutes=i - 1))

    result = get_explore_feed(db_session, page=1, page_size=PAGE_SIZE)

    assert result.page == 1
    assert result.page_size == PAGE_SIZE
    assert len(result.posts) == 20
    assert [post.content for post in result.posts[:3]] == ["Post 25", "Post 24", "Post 23"]
    assert result.posts[-1].content == "Post 6"


# AC-034: the remaining posts come back on the second page, with none repeated.
def test_ac034_get_explore_feed_returns_remaining_posts_on_second_page(
    db_session: Session,
) -> None:
    member = _make_member(db_session)
    base = datetime(2030, 1, 1, 8, 0)
    for i in range(1, 26):
        _post(db_session, member.id, f"Post {i}", base + timedelta(minutes=i - 1))

    result = get_explore_feed(db_session, page=2, page_size=PAGE_SIZE)

    assert result.page == 2
    assert [post.content for post in result.posts[:5]] == [
        "Post 5",
        "Post 4",
        "Post 3",
        "Post 2",
        "Post 1",
    ]


# AC-024: the explore timeline can be read with no signed-in caller at all, since
# `get_explore_feed` takes no `current_user` dependency.
def test_ac024_get_explore_feed_is_public_to_a_logged_out_visitor(db_session: Session) -> None:
    member = _make_member(db_session)
    _post(db_session, member.id, "readable by guests", datetime(2030, 2, 1, 9, 0))

    result = get_explore_feed(db_session, page=1, page_size=PAGE_SIZE)

    assert any(post.content == "readable by guests" for post in result.posts)
