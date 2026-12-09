"""Integration tests for US-012: unfollow a member.

Covers DELETE /users/{id}/follow: unfollowing a member removes the follow relationship,
decreases their follower count by one, and removes their posts from the follower's home
feed (AC-028). Also covers rejecting an unfollow when no relationship exists, when the
caller is not authenticated, and when the target member does not exist.
"""

from uuid import uuid4

from fastapi.testclient import TestClient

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


def test_tc024_unfollow_removes_relationship_decreases_followers_and_hides_posts(
    client: TestClient,
) -> None:
    alice = _register(client, "alice")
    bob = _register(client, "bob")

    bob["client"].post("/posts", json={"text": "Hello from Bob"})

    follow_response = alice["client"].post(f"/users/{bob['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    before = client.get("/users/bob")
    assert before.status_code == 200, before.text
    assert before.json()["followersCount"] == 1

    unfollow_response = alice["client"].delete(f"/users/{bob['id']}/follow")
    assert unfollow_response.status_code == 200, unfollow_response.text
    assert unfollow_response.json()["following"] is False

    after = client.get("/users/bob")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == 0

    feed_response = alice["client"].get("/feed/home")
    assert feed_response.status_code == 200, feed_response.text
    feed_texts = [post["content"] for post in feed_response.json().get("posts", [])]
    assert "Hello from Bob" not in feed_texts


def test_tc025_unfollow_a_member_not_currently_followed_fails(client: TestClient) -> None:
    carol = _register(client, "carol")
    dave = _register(client, "dave")

    before = client.get("/users/dave")
    assert before.status_code == 200, before.text
    before_count = before.json()["followersCount"]

    response = carol["client"].delete(f"/users/{dave['id']}/follow")
    assert response.status_code == 400, response.text

    after = client.get("/users/dave")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == before_count


def test_tc026_unfollow_without_signing_in_is_rejected(client: TestClient) -> None:
    erin = _register(client, "erin")
    frank = _register(client, "frank")

    follow_response = erin["client"].post(f"/users/{frank['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    midway = client.get("/users/frank")
    assert midway.status_code == 200, midway.text
    assert midway.json()["followersCount"] == 1

    anonymous = TestClient(app)
    response = anonymous.delete(f"/users/{frank['id']}/follow")
    assert response.status_code == 401, response.text

    after = client.get("/users/frank")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == 1


def test_tc027_unfollow_a_non_existent_member_id_fails(auth_client: TestClient) -> None:
    response = auth_client.delete("/users/U-999999/follow")

    assert response.status_code == 404, response.text
