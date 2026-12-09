"""Integration tests for US-014: browse recent posts in the explore timeline.

Covers GET /feed/explore: recent public posts ordered newest first regardless of who
the caller follows (AC-032), open to a logged-out visitor with no session token
(AC-033), and paginated 20 posts per page with a way to reach the next page (AC-034).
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


def test_tc089_explore_timeline_returns_recent_posts_newest_first_regardless_of_follows(
    client: TestClient,
) -> None:
    alice = _register(client, "alice")
    marco = _register(client, "marco")
    elena = _register(client, "elena")
    priya = _register(client, "priya")

    follow_response = alice["client"].post(f"/users/{marco['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    post_9001 = marco["client"].post("/posts", json={"text": "POST-9001"})
    assert post_9001.status_code == 201, post_9001.text
    post_9002 = elena["client"].post("/posts", json={"text": "POST-9002"})
    assert post_9002.status_code == 201, post_9002.text
    post_9003 = priya["client"].post("/posts", json={"text": "POST-9003"})
    assert post_9003.status_code == 201, post_9003.text
    post_9004 = marco["client"].post("/posts", json={"text": "POST-9004"})
    assert post_9004.status_code == 201, post_9004.text
    post_9005 = elena["client"].post("/posts", json={"text": "POST-9005"})
    assert post_9005.status_code == 201, post_9005.text

    response = alice["client"].get("/feed/explore")

    assert response.status_code == 200, response.text
    contents = [post["content"] for post in response.json()["posts"]]
    assert contents[:5] == ["POST-9005", "POST-9004", "POST-9003", "POST-9002", "POST-9001"]


def test_tc091_explore_timeline_accessible_with_no_session_token(client: TestClient) -> None:
    marco = _register(client, "marco")

    post_response = marco["client"].post("/posts", json={"text": "POST-9010"})
    assert post_response.status_code == 201, post_response.text

    response = client.get("/feed/explore")

    assert response.status_code == 200, response.text
    contents = [post["content"] for post in response.json()["posts"]]
    assert "POST-9010" in contents


def test_tc093_explore_timeline_returns_20_posts_per_page_with_a_next_page_indicator(
    client: TestClient,
) -> None:
    marco = _register(client, "marco")
    elena = _register(client, "elena")
    priya = _register(client, "priya")
    authors = [marco, elena, priya]

    for number in range(25):
        author = authors[number % 3]
        post_response = author["client"].post("/posts", json={"text": f"POST-{9100 + number}"})
        assert post_response.status_code == 201, post_response.text

    first_page = client.get("/feed/explore")

    assert first_page.status_code == 200, first_page.text
    first_body = first_page.json()
    first_contents = [post["content"] for post in first_body["posts"]]
    assert len(first_contents) == 20
    assert first_contents == [f"POST-{number}" for number in range(9124, 9104, -1)]
    # A further page is available: fewer posts are on this page than exist in total.
    assert first_body["page"] * first_body["pageSize"] < first_body["total"]

    second_page = client.get("/feed/explore", params={"page": first_body["page"] + 1})

    assert second_page.status_code == 200, second_page.text
    second_body = second_page.json()
    second_contents = [post["content"] for post in second_body["posts"]]
    # The remaining 5 posts come first, newest-first; the shared database also carries
    # two older demo posts (seeded by migration, older than every post made here), which
    # legitimately surface after them on this page per AC-032.
    assert second_contents[:5] == [f"POST-{number}" for number in range(9104, 9099, -1)]
    assert set(second_contents[5:]) == {
        "Just finished my morning coffee ritual.",
        "New poem up on my blog!",
    }
    assert not (set(first_contents) & set(second_contents))


def test_tc094_no_further_next_page_indicator_once_all_posts_have_been_retrieved(
    client: TestClient,
) -> None:
    marco = _register(client, "marco")
    elena = _register(client, "elena")
    priya = _register(client, "priya")
    authors = [marco, elena, priya]

    for number in range(25):
        author = authors[number % 3]
        post_response = author["client"].post("/posts", json={"text": f"POST-{9100 + number}"})
        assert post_response.status_code == 201, post_response.text

    first_page = client.get("/feed/explore")

    assert first_page.status_code == 200, first_page.text
    first_body = first_page.json()
    first_contents = [post["content"] for post in first_body["posts"]]
    assert first_contents == [f"POST-{number}" for number in range(9124, 9104, -1)]
    assert first_body["page"] * first_body["pageSize"] < first_body["total"]

    second_page = client.get("/feed/explore", params={"page": first_body["page"] + 1})

    assert second_page.status_code == 200, second_page.text
    second_body = second_page.json()
    second_contents = [post["content"] for post in second_body["posts"]]
    # The remaining 5 posts come first, newest-first; the shared database also carries
    # two older demo posts (seeded by migration, older than every post made here), which
    # legitimately surface after them on this page per AC-032.
    assert second_contents[:5] == [f"POST-{number}" for number in range(9104, 9099, -1)]
    assert set(second_contents[5:]) == {
        "Just finished my morning coffee ritual.",
        "New poem up on my blog!",
    }
    # No further page: every post has now been reached.
    assert second_body["page"] * second_body["pageSize"] >= second_body["total"]
