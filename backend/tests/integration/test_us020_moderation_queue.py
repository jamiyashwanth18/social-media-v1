"""Integration tests for US-020: review the moderation report queue.

Covers GET /moderation/reports: an admin sees reported content together with
the reporter and the reason given (AC-047), and a regular member -- signed in
or signed out -- is refused access to the queue (AC-048, NFR-006).
"""

from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import strong_password


def _register(client: TestClient, username: str, display_name: str) -> TestClient:
    """Registers a member with the given username and returns a client signed in as them."""
    pw = strong_password()
    email = f"{username}-{uuid4().hex[:8]}@example.com"
    response = client.post(
        "/auth/register",
        json={
            "email": email,
            "username": username,
            "displayName": display_name,
            "bio": "Just here to chat.",
            "password": pw,
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()

    signed_in = TestClient(app)
    signed_in.headers["Authorization"] = f"Bearer {body['token']}"
    return signed_in


def test_tc123_admin_sees_reported_post_with_content_reporter_and_reason(
    client: TestClient, admin_client: TestClient
) -> None:
    bob = _register(client, "bob", "Bob")
    alice = _register(client, "alice", "Alice")

    post_response = bob.post("/posts", json={"text": "Buy cheap watches now!!!"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    report_response = alice.post(f"/posts/{post_id}/report", json={"reason": "Spam advertising"})
    assert report_response.status_code == 201, report_response.text

    reports_response = admin_client.get("/moderation/reports")

    assert reports_response.status_code == 200, reports_response.text
    reports = reports_response.json()["reports"]
    matching = [r for r in reports if r["postId"] == post_id]
    assert len(matching) == 1
    entry = matching[0]
    assert entry["postContent"] == "Buy cheap watches now!!!"
    assert entry["reporterUsername"] == "alice"
    assert entry["reason"] == "Spam advertising"


def test_tc125_regular_member_is_refused_access_to_the_report_queue_via_api(
    auth_client: TestClient,
) -> None:
    response = auth_client.get("/moderation/reports")

    assert response.status_code == 403, response.text


def test_tc127_logged_out_visitor_is_refused_access_to_the_report_queue(
    client: TestClient,
) -> None:
    response = client.get("/moderation/reports")

    assert response.status_code == 401, response.text
