"""Integration tests for US-005: see follower and following counts on a profile.

Covers GET /users/{username}'s `followersCount` and `followingCount` (AC-013), and that
a follow or unfollow made through POST/DELETE /users/{id}/follow is reflected the next
time the profile is reloaded (AC-014).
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


def _follow(follower: dict, target_id: str) -> None:
    response = follower["client"].post(f"/users/{target_id}/follow")
    assert response.status_code in (200, 201, 204), response.text


def _unfollow(follower: dict, target_id: str) -> None:
    response = follower["client"].delete(f"/users/{target_id}/follow")
    assert response.status_code in (200, 204), response.text


def test_tc034_profile_shows_correct_follower_and_following_counts(client: TestClient) -> None:
    maria = _register(client, "maria_t")
    alice = _register(client, "alice_w")
    bob = _register(client, "bob_n")
    carol = _register(client, "carol_j")
    dan = _register(client, "dan_h")
    eve = _register(client, "eve_s")

    _follow(alice, maria["id"])
    _follow(bob, maria["id"])
    _follow(carol, maria["id"])
    _follow(maria, dan["id"])
    _follow(maria, eve["id"])

    response = client.get("/users/maria_t")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["followersCount"] == 3
    assert body["followingCount"] == 2


def test_tc036_profile_shows_zero_counts_for_a_member_with_no_relationships(
    client: TestClient,
) -> None:
    _register(client, "zoe_k")

    response = client.get("/users/zoe_k")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["followersCount"] == 0
    assert body["followingCount"] == 0


def test_tc037_follower_count_increases_after_a_new_follow(client: TestClient) -> None:
    nina = _register(client, "nina_r")
    followers = [_register(client, f"nina_follower_{i}") for i in range(5)]
    for follower in followers:
        _follow(follower, nina["id"])
    followee = _register(client, "nina_followee")
    _follow(nina, followee["id"])
    omar = _register(client, "omar_v")

    before = client.get("/users/nina_r")
    assert before.status_code == 200, before.text
    assert before.json()["followersCount"] == 5

    follow_response = omar["client"].post(f"/users/{nina['id']}/follow")
    assert follow_response.status_code in (200, 201, 204), follow_response.text

    after = client.get("/users/nina_r")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == 6


def test_tc038_follower_count_decreases_after_an_unfollow(client: TestClient) -> None:
    nina = _register(client, "nina_r")
    followers = [_register(client, f"nina_follower_{i}") for i in range(5)]
    for follower in followers:
        _follow(follower, nina["id"])
    omar = _register(client, "omar_v")
    _follow(omar, nina["id"])

    before = client.get("/users/nina_r")
    assert before.status_code == 200, before.text
    assert before.json()["followersCount"] == 6

    unfollow_response = omar["client"].delete(f"/users/{nina['id']}/follow")
    assert unfollow_response.status_code in (200, 204), unfollow_response.text

    after = client.get("/users/nina_r")
    assert after.status_code == 200, after.text
    assert after.json()["followersCount"] == 5
