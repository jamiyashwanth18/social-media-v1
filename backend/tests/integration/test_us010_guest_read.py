"""Integration tests for US-010: read posts without an account.

Covers reading a post, its replies, a profile, a member's posts and the explore
timeline without authentication (AC-024), and gating like, reply, follow and
report behind a sign-in/register prompt for a logged-out visitor (AC-025).
"""

from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import strong_password


def _register(client: TestClient, username: str, display_name: str) -> dict:
    """Registers a new member with `username` and returns its id and a signed-in client."""
    pw = strong_password()
    email = f"{username}-{uuid4().hex[:8]}@example.com"
    response = client.post(
        "/auth/register",
        json={
            "email": email,
            "username": username,
            "displayName": display_name,
            "bio": "A short bio.",
            "password": pw,
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()

    signed_in = TestClient(app)
    signed_in.headers["Authorization"] = f"Bearer {body['token']}"
    return {"id": body["user"]["id"], "username": username, "client": signed_in}


def test_tc118_logged_out_reads_succeed_without_authentication(client: TestClient) -> None:
    dana = _register(client, "dana123", "Dana")
    assert "Authorization" not in client.headers

    post_response = dana["client"].post("/posts", json={"text": "Hello from dana123"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    reply_1 = dana["client"].post(f"/posts/{post_id}/replies", json={"text": "Nice one"})
    assert reply_1.status_code == 201, reply_1.text
    reply_2 = dana["client"].post(f"/posts/{post_id}/replies", json={"text": "Agreed"})
    assert reply_2.status_code == 201, reply_2.text

    post_get = client.get(f"/posts/{post_id}")
    assert post_get.status_code == 200, post_get.text
    post_body = post_get.json()
    assert post_body["content"] == "Hello from dana123"
    assert "likeCount" in post_body

    replies_get = client.get(f"/posts/{post_id}/replies")
    assert replies_get.status_code == 200, replies_get.text
    reply_texts = [r["content"] for r in replies_get.json()["replies"]]
    assert "Nice one" in reply_texts
    assert "Agreed" in reply_texts

    profile_get = client.get("/users/dana123")
    assert profile_get.status_code == 200, profile_get.text
    profile_body = profile_get.json()
    assert profile_body["username"] == "dana123"
    assert profile_body["displayName"] == "Dana"

    posts_get = client.get("/users/dana123/posts")
    assert posts_get.status_code == 200, posts_get.text
    post_contents = [p["content"] for p in posts_get.json()["posts"]]
    assert "Hello from dana123" in post_contents

    explore_get = client.get("/feed/explore")
    assert explore_get.status_code == 200, explore_get.text
    explore_contents = [p["content"] for p in explore_get.json()["posts"]]
    assert "Hello from dana123" in explore_contents


def test_tc120_unauthenticated_write_attempts_on_a_post_are_rejected(client: TestClient) -> None:
    dana = _register(client, "dana123", "Dana")
    assert "Authorization" not in client.headers

    post_response = dana["client"].post("/posts", json={"text": "Hello from dana123"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    reply_1 = dana["client"].post(f"/posts/{post_id}/replies", json={"text": "First reply"})
    assert reply_1.status_code == 201, reply_1.text
    reply_2 = dana["client"].post(f"/posts/{post_id}/replies", json={"text": "Second reply"})
    assert reply_2.status_code == 201, reply_2.text

    like_response = client.post(f"/posts/{post_id}/like")
    assert like_response.status_code == 401, like_response.text

    reply_response = client.post(f"/posts/{post_id}/replies", json={"text": "Nice post!"})
    assert reply_response.status_code == 401, reply_response.text

    follow_response = client.post(f"/users/{dana['id']}/follow")
    assert follow_response.status_code == 401, follow_response.text

    report_response = client.post(f"/posts/{post_id}/report", json={"reason": "Spam"})
    assert report_response.status_code == 401, report_response.text

    post_get = client.get(f"/posts/{post_id}")
    assert post_get.status_code == 200, post_get.text
    assert post_get.json()["likeCount"] == 0

    replies_get = client.get(f"/posts/{post_id}/replies")
    assert replies_get.status_code == 200, replies_get.text
    assert len(replies_get.json()["replies"]) == 2

    profile_get = client.get("/users/dana123")
    assert profile_get.status_code == 200, profile_get.text
    assert profile_get.json()["followersCount"] == 0
