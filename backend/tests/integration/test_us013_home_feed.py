"""Integration tests for US-013: view my follow-based home feed.

Covers GET /feed/home: posts from followed members appear newest first (AC-029), an
empty feed is reported when following nobody or when the followed have no posts
(AC-030), and the feed is paginated 20 posts per page with a way to reach the next
page (AC-031).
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


def test_tc073_home_feed_returns_followed_members_posts_newest_first(client: TestClient) -> None:
    maria = _register(client, "maria")
    alice = _register(client, "alice")
    bob = _register(client, "bob")

    follow_alice = maria["client"].post(f"/users/{alice['id']}/follow")
    assert follow_alice.status_code in (200, 201), follow_alice.text
    follow_bob = maria["client"].post(f"/users/{bob['id']}/follow")
    assert follow_bob.status_code in (200, 201), follow_bob.text

    alice_post = alice["client"].post("/posts", json={"text": "Morning run done"})
    assert alice_post.status_code == 201, alice_post.text
    bob_post = bob["client"].post("/posts", json={"text": "Coffee time"})
    assert bob_post.status_code == 201, bob_post.text

    feed_response = maria["client"].get("/feed/home")

    assert feed_response.status_code == 200, feed_response.text
    posts = feed_response.json()["posts"]
    contents = [post["content"] for post in posts]
    assert contents.index("Coffee time") < contents.index("Morning run done")


def test_tc075_home_feed_rejects_unauthenticated_requests(client: TestClient) -> None:
    response = client.get("/feed/home")

    assert response.status_code == 401, response.text


def test_tc076_home_feed_is_empty_when_following_nobody(client: TestClient) -> None:
    nina = _register(client, "nina")

    response = nina["client"].get("/feed/home")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["posts"] == []
    assert body["total"] == 0


def test_tc077_home_feed_is_empty_when_followed_members_have_no_posts(client: TestClient) -> None:
    omar = _register(client, "omar")
    priya = _register(client, "priya")

    follow_response = omar["client"].post(f"/users/{priya['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    response = omar["client"].get("/feed/home")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["posts"] == []
    assert body["total"] == 0


def test_tc079_home_feed_returns_first_page_of_20_when_more_than_20_posts_exist(
    client: TestClient,
) -> None:
    sara = _register(client, "sara")
    tom = _register(client, "tom")

    follow_response = sara["client"].post(f"/users/{tom['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    for number in range(1, 26):
        post_response = tom["client"].post("/posts", json={"text": f"Post {number}"})
        assert post_response.status_code == 201, post_response.text

    response = sara["client"].get("/feed/home")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["page"] == 1
    assert body["pageSize"] == 20
    assert body["total"] == 25
    contents = [post["content"] for post in body["posts"]]
    assert len(contents) == 20
    assert contents == [f"Post {number}" for number in range(25, 5, -1)]
    # A further page is available: fewer posts are on this page than exist in total.
    assert body["page"] * body["pageSize"] < body["total"]


def test_tc080_home_feed_returns_remaining_posts_on_second_page(client: TestClient) -> None:
    sara = _register(client, "sara")
    tom = _register(client, "tom")

    follow_response = sara["client"].post(f"/users/{tom['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    for number in range(1, 26):
        post_response = tom["client"].post("/posts", json={"text": f"Post {number}"})
        assert post_response.status_code == 201, post_response.text

    first_page = sara["client"].get("/feed/home")
    assert first_page.status_code == 200, first_page.text

    response = sara["client"].get("/feed/home", params={"page": 2})

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["page"] == 2
    assert body["pageSize"] == 20
    assert body["total"] == 25
    contents = [post["content"] for post in body["posts"]]
    assert contents == [f"Post {number}" for number in range(5, 0, -1)]
    # No further page: every post has now been reached.
    assert body["page"] * body["pageSize"] >= body["total"]


def test_tc081_home_feed_shows_no_next_page_when_exactly_20_posts_exist(
    client: TestClient,
) -> None:
    uma = _register(client, "uma")
    victor = _register(client, "victor")

    follow_response = uma["client"].post(f"/users/{victor['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    for number in range(1, 21):
        post_response = victor["client"].post("/posts", json={"text": f"Post {number}"})
        assert post_response.status_code == 201, post_response.text

    response = uma["client"].get("/feed/home")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["page"] == 1
    assert body["pageSize"] == 20
    assert body["total"] == 20
    contents = [post["content"] for post in body["posts"]]
    assert contents == [f"Post {number}" for number in range(20, 0, -1)]
    # No further page: all available posts already fit on this one.
    assert body["page"] * body["pageSize"] >= body["total"]
