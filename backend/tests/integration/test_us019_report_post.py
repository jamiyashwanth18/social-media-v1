"""Integration tests for US-019: report a post.

Covers POST /posts/{id}/report: a signed-in member reporting a post, with or
without a reason, is recorded and added to the moderation queue with a
confirmation (AC-045), reporting without being signed in or reporting a post
that does not exist is rejected, and reporting the same post twice by the same
member does not duplicate the report in the queue (AC-046).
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


def test_tc106_report_a_post_with_a_reason_succeeds(client: TestClient) -> None:
    ben = _register(client, "ben", "Ben")
    ava = _register(client, "ava", "Ava")

    post_response = ben.post("/posts", json={"text": "POST-5001"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    response = ava.post(f"/posts/{post_id}/report", json={"reason": "Contains hate speech"})

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["postId"] == post_id
    assert body["reporterUsername"] == "ava"
    assert body["reason"] == "Contains hate speech"
    assert "id" in body and body["id"]


def test_tc107_report_a_post_without_a_reason_succeeds(client: TestClient) -> None:
    ben = _register(client, "ben", "Ben")
    ava = _register(client, "ava", "Ava")

    post_response = ben.post("/posts", json={"text": "POST-5002"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    response = ava.post(f"/posts/{post_id}/report", json={})

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["postId"] == post_id
    assert body["reporterUsername"] == "ava"
    assert body["reason"] is None


def test_tc108_report_a_post_without_signing_in_is_rejected(client: TestClient) -> None:
    ben = _register(client, "ben", "Ben")

    post_response = ben.post("/posts", json={"text": "POST-5003"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    response = client.post(f"/posts/{post_id}/report", json={"reason": "Looks like spam"})

    assert response.status_code == 401, response.text


def test_tc109_report_a_non_existent_post_is_rejected(client: TestClient) -> None:
    ava = _register(client, "ava", "Ava")

    response = ava.post("/posts/P-9999/report", json={"reason": "Rule-breaking content"})

    assert response.status_code == 404, response.text


def test_tc111_reporting_the_same_post_twice_does_not_duplicate_the_report(
    client: TestClient,
) -> None:
    ben = _register(client, "ben", "Ben")
    ava = _register(client, "ava", "Ava")

    post_response = ben.post("/posts", json={"text": "POST-5001"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    first_response = ava.post(f"/posts/{post_id}/report", json={"reason": "Contains hate speech"})
    assert first_response.status_code == 201, first_response.text

    second_response = ava.post(
        f"/posts/{post_id}/report", json={"reason": "Contains hate speech again"}
    )

    assert second_response.status_code == 201, second_response.text
    body = second_response.json()
    assert body["postId"] == post_id
    assert body["reporterUsername"] == "ava"

    mia = _register(client, "mia", "Mia")
    reports_response = mia.get("/moderation/reports")

    assert reports_response.status_code == 200, reports_response.text
    reports = reports_response.json()["reports"]
    matching = [r for r in reports if r["postId"] == post_id and r["reporterUsername"] == "ava"]
    assert len(matching) == 1
