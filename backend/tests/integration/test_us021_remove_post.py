"""Integration tests for US-021: remove a reported post.

Covers POST /moderation/posts/{id}/remove: an admin removes a reported post and it
disappears from its own endpoint, the author's posts and the explore timeline, and its
report is marked resolved (AC-049); a moderator (not only an admin) can do the same; a
regular member is refused (AC-049, NFR-006); and removing a post that does not exist is
rejected as not found.
"""

from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import MODERATOR_ROLE, ensure_user
from app.main import app
from tests.helpers import strong_password


def _register(client: TestClient, username: str) -> dict:
    """Registers a new member with `username` and returns its id and a signed-in client."""
    pw = strong_password()
    email = f"{username}-{uuid4().hex[:8]}@example.com"
    response = client.post(
        "/auth/register",
        json={
            "email": email,
            "username": username,
            "displayName": username.replace("_", " ").title(),
            "bio": "A short bio.",
            "password": pw,
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()

    signed_in = TestClient(app)
    signed_in.headers["Authorization"] = f"Bearer {body['token']}"
    return {"id": body["user"]["id"], "username": username, "client": signed_in}


def _moderator_client(db_session: Session) -> TestClient:
    """A new client, signed in through /auth/login as a moderator made for this test only."""
    email = f"moderator-{uuid4().hex[:12]}@example.com"
    pw = strong_password()
    ensure_user(db_session, email=email, password=pw, role=MODERATOR_ROLE)
    signed_in = TestClient(app)
    response = signed_in.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    signed_in.headers["Authorization"] = f"Bearer {response.json()['token']}"
    return signed_in


def test_tc128_admin_removes_a_reported_post_and_it_disappears_everywhere_report_resolved(
    client: TestClient, admin_client: TestClient
) -> None:
    maria = _register(client, "maria_m")
    alice = _register(client, "alice_a")

    post_response = maria["client"].post("/posts", json={"text": "Spam content here"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    report_response = alice["client"].post(f"/posts/{post_id}/report", json={"reason": "spam"})
    assert report_response.status_code == 201, report_response.text

    before_reports = admin_client.get("/moderation/reports")
    assert before_reports.status_code == 200, before_reports.text
    before_matching = [r for r in before_reports.json()["reports"] if r["postId"] == post_id]
    assert len(before_matching) == 1
    assert before_matching[0]["reporterUsername"] == "alice_a"
    assert before_matching[0]["reason"] == "spam"
    assert before_matching[0]["resolved"] is False

    remove_response = admin_client.post(f"/moderation/posts/{post_id}/remove")
    assert remove_response.status_code == 200, remove_response.text
    remove_body = remove_response.json()
    assert remove_body["removed"] is True

    get_response = client.get(f"/posts/{post_id}")
    assert get_response.status_code == 404, get_response.text

    profile_posts = client.get("/users/maria_m/posts")
    assert profile_posts.status_code == 200, profile_posts.text
    profile_ids = [post["id"] for post in profile_posts.json()["posts"]]
    assert post_id not in profile_ids

    explore_feed = client.get("/feed/explore")
    assert explore_feed.status_code == 200, explore_feed.text
    explore_ids = [post["id"] for post in explore_feed.json()["posts"]]
    assert post_id not in explore_ids

    after_reports = admin_client.get("/moderation/reports")
    assert after_reports.status_code == 200, after_reports.text
    after_matching = [r for r in after_reports.json()["reports"] if r["postId"] == post_id]
    assert len(after_matching) == 1
    assert after_matching[0]["resolved"] is True

    # Removal from search results is not verified here: no search endpoint exists in
    # this API spec.


def test_tc129_moderator_removes_a_reported_post_report_resolved(
    client: TestClient, db_session: Session
) -> None:
    diego = _register(client, "diego_d")
    reporter = _register(client, "reporter_1")
    moderator = _moderator_client(db_session)

    post_response = diego["client"].post("/posts", json={"text": "Banned content here"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    report_response = reporter["client"].post(
        f"/posts/{post_id}/report", json={"reason": "hate speech"}
    )
    assert report_response.status_code == 201, report_response.text

    remove_response = moderator.post(f"/moderation/posts/{post_id}/remove")
    assert remove_response.status_code == 200, remove_response.text
    assert remove_response.json()["removed"] is True

    get_response = client.get(f"/posts/{post_id}")
    assert get_response.status_code == 404, get_response.text

    reports_response = moderator.get("/moderation/reports")
    assert reports_response.status_code == 200, reports_response.text
    matching = [r for r in reports_response.json()["reports"] if r["postId"] == post_id]
    assert len(matching) == 1
    assert matching[0]["resolved"] is True


def test_tc130_regular_member_cannot_remove_a_reported_post(
    client: TestClient, auth_client: TestClient
) -> None:
    sara = _register(client, "sara_s")
    reporter = _register(client, "reporter_2")

    post_response = sara["client"].post("/posts", json={"text": "Content under dispute"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    report_response = reporter["client"].post(
        f"/posts/{post_id}/report", json={"reason": "disputed"}
    )
    assert report_response.status_code == 201, report_response.text

    remove_response = auth_client.post(f"/moderation/posts/{post_id}/remove")
    assert remove_response.status_code == 403, remove_response.text

    get_response = client.get(f"/posts/{post_id}")
    assert get_response.status_code == 200, get_response.text


def test_tc131_removing_a_post_that_does_not_exist_is_rejected(
    admin_client: TestClient,
) -> None:
    response = admin_client.post("/moderation/posts/P-9999/remove")

    assert response.status_code == 404, response.text
