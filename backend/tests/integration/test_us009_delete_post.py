"""Integration tests for US-009: delete my own post.

Covers DELETE /posts/{id}: the owner deletes their post and it disappears from its own
endpoint, the owner's post list and the home feed of a follower (AC-022), deleting an
already-deleted or unknown post is refused as not found (AC-022), and a member who is
not the post's owner is not permitted to delete it, leaving it unchanged (AC-023, NFR-006).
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


def test_tc059_owner_deletes_own_post_and_it_disappears_everywhere(client: TestClient) -> None:
    text = "Hello world, this is my first post"

    alice = _register(client, "alice")
    bob = _register(client, "bob")

    follow_response = bob["client"].post(f"/users/{alice['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    create_response = alice["client"].post("/posts", json={"text": text})
    assert create_response.status_code == 201, create_response.text
    post_id = create_response.json()["id"]

    before = client.get(f"/posts/{post_id}")
    assert before.status_code == 200, before.text

    delete_response = alice["client"].delete(f"/posts/{post_id}")
    assert delete_response.status_code in (200, 204), delete_response.text

    after = client.get(f"/posts/{post_id}")
    assert after.status_code == 404, after.text

    profile_posts = client.get(f"/users/{alice['username']}/posts")
    assert profile_posts.status_code == 200, profile_posts.text
    profile_ids = [post["id"] for post in profile_posts.json()["posts"]]
    assert post_id not in profile_ids

    home_feed = bob["client"].get("/feed/home")
    assert home_feed.status_code == 200, home_feed.text
    feed_ids = [post["id"] for post in home_feed.json()["posts"]]
    assert post_id not in feed_ids

    # No `/feed/explore` endpoint exists in the API spec (only `/feed/home`), so the
    # case's explore-timeline check cannot be called here; see `risk`.


def test_tc061_deleting_a_post_that_no_longer_exists_is_refused(auth_client: TestClient) -> None:
    response = auth_client.delete("/posts/POST-9999")

    assert response.status_code == 404, response.text


def test_tc063_member_cannot_delete_another_members_post(client: TestClient) -> None:
    text = "My own thought"

    alice = _register(client, "alice")
    bob = _register(client, "bob")

    create_response = alice["client"].post("/posts", json={"text": text})
    assert create_response.status_code == 201, create_response.text
    post_id = create_response.json()["id"]

    delete_response = bob["client"].delete(f"/posts/{post_id}")
    assert delete_response.status_code == 403, delete_response.text

    get_response = client.get(f"/posts/{post_id}")
    assert get_response.status_code == 200, get_response.text
