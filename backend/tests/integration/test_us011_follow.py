"""Integration tests for US-011: follow another member.

Covers POST /users/{id}/follow: following a member raises their follower count by one
and surfaces their future posts in the follower's home feed (AC-026), and following
one's own profile is rejected (AC-027).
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


def test_tc040_follow_another_member_increases_followers_and_shows_future_posts_in_feed(
    client: TestClient,
) -> None:
    alice = _register(client, "alice")
    bob = _register(client, "bob")

    before = client.get("/users/bob")
    assert before.status_code == 200, before.text
    assert before.json()["followersCount"] == 0

    follow_response = alice["client"].post(f"/users/{bob['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text
    assert follow_response.json()["following"] is True

    after = client.get("/users/bob")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == 1

    post_response = bob["client"].post("/posts", json={"text": "Hello followers!"})
    assert post_response.status_code == 201, post_response.text

    feed_response = alice["client"].get("/feed/home")
    assert feed_response.status_code == 200, feed_response.text
    feed_texts = [post["content"] for post in feed_response.json().get("posts", [])]
    assert "Hello followers!" in feed_texts


def test_tc041_following_a_non_existent_member_is_rejected(auth_client: TestClient) -> None:
    response = auth_client.post("/users/U-999999/follow")

    assert response.status_code == 404, response.text


def test_tc042_following_an_already_followed_member_does_not_double_the_follower_count(
    client: TestClient,
) -> None:
    alice = _register(client, "alice")
    bob = _register(client, "bob")

    first_follow = alice["client"].post(f"/users/{bob['id']}/follow")
    assert first_follow.status_code in (200, 201), first_follow.text

    midway = client.get("/users/bob")
    assert midway.status_code == 200, midway.text
    assert midway.json()["followersCount"] == 1

    second_follow = alice["client"].post(f"/users/{bob['id']}/follow")
    assert second_follow.status_code in (200, 201), second_follow.text
    assert second_follow.json()["following"] is True

    after = client.get("/users/bob")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == 1


def test_tc044_following_ones_own_profile_is_rejected(client: TestClient) -> None:
    alice = _register(client, "alice")

    response = alice["client"].post(f"/users/{alice['id']}/follow")

    assert response.status_code == 400, response.text
