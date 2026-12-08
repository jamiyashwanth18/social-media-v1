"""Integration tests for US-004: view a public member profile.

Covers GET /users/{username} and GET /users/{username}/posts: the public profile and
post list are shown to a signed-in member and to a logged-out visitor alike
(AC-011, AC-012).
"""

from fastapi.testclient import TestClient


def test_tc001_fetch_public_profile_and_posts_for_an_existing_member(
    auth_client: TestClient,
) -> None:
    username = "luna_writes"

    profile_response = auth_client.get(f"/users/{username}")

    assert profile_response.status_code == 200, profile_response.text
    profile = profile_response.json()
    assert profile["username"] == "luna_writes"
    assert profile["displayName"] == "Luna Reyes"
    assert profile["bio"] == "Poet and coffee enthusiast."

    posts_response = auth_client.get(f"/users/{username}/posts")

    assert posts_response.status_code == 200, posts_response.text
    posts_body = posts_response.json()
    contents = {post["content"] for post in posts_body["posts"]}
    assert contents == {
        "Just finished my morning coffee ritual.",
        "New poem up on my blog!",
    }
    assert posts_body["total"] == 2


def test_tc002_fetch_profile_for_a_username_that_does_not_exist(
    auth_client: TestClient,
) -> None:
    username = "nobody_404"

    response = auth_client.get(f"/users/{username}")

    assert response.status_code == 404, response.text


def test_tc004_fetch_public_profile_and_posts_with_no_auth_token(client: TestClient) -> None:
    username = "luna_writes"
    assert "Authorization" not in client.headers

    profile_response = client.get(f"/users/{username}")

    assert profile_response.status_code == 200, profile_response.text
    profile = profile_response.json()
    assert profile["username"] == "luna_writes"
    assert profile["displayName"] == "Luna Reyes"
    assert profile["bio"] == "Poet and coffee enthusiast."

    posts_response = client.get(f"/users/{username}/posts")

    assert posts_response.status_code == 200, posts_response.text
    posts_body = posts_response.json()
    contents = {post["content"] for post in posts_body["posts"]}
    assert contents == {
        "Just finished my morning coffee ritual.",
        "New poem up on my blog!",
    }
    assert posts_body["total"] == 2
