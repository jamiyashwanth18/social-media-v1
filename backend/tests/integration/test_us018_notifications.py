"""Integration tests for US-018: receive in-app notifications for social activity.

Covers GET /notifications and POST /notifications/read: following a member notifies
them (AC-042), liking or replying to a post notifies its author with the member, the
action and the post (AC-043), and viewing notifications marks them read and updates
the unread count (AC-044).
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


def _post(author: dict, text: str) -> str:
    response = author["client"].post("/posts", json={"text": text})
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_tc134_follow_creates_a_notification_for_the_followed_member(client: TestClient) -> None:
    alice = _register(client, "alice", "Alice")
    bob = _register(client, "bob", "Bob")

    before = alice["client"].get("/notifications")
    assert before.status_code == 200, before.text
    assert before.json()["unreadCount"] == 0

    follow_response = bob["client"].post(f"/users/{alice['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text
    assert follow_response.json()["following"] is True

    after = alice["client"].get("/notifications")
    assert after.status_code == 200, after.text
    body = after.json()
    assert body["unreadCount"] == 1
    matching = [
        n for n in body["notifications"] if n["type"] == "follow" and n["actorUsername"] == "bob"
    ]
    assert len(matching) == 1


def test_tc136_like_creates_a_notification_identifying_the_member_action_and_post(
    client: TestClient,
) -> None:
    alice = _register(client, "alice", "Alice")
    bob = _register(client, "bob", "Bob")
    post_id = _post(alice, "Hello world")

    before = alice["client"].get("/notifications")
    assert before.status_code == 200, before.text
    assert before.json()["unreadCount"] == 0

    like_response = bob["client"].post(f"/posts/{post_id}/like")
    assert like_response.status_code == 200, like_response.text
    assert like_response.json()["likedByMe"] is True

    after = alice["client"].get("/notifications")
    assert after.status_code == 200, after.text
    body = after.json()
    assert body["unreadCount"] == 1
    matching = [
        n
        for n in body["notifications"]
        if n["type"] == "like" and n["actorUsername"] == "bob" and n["postId"] == post_id
    ]
    assert len(matching) == 1


def test_tc137_reply_creates_a_notification_identifying_the_member_action_and_post(
    client: TestClient,
) -> None:
    alice = _register(client, "alice", "Alice")
    bob = _register(client, "bob", "Bob")
    post_id = _post(alice, "Good morning")

    before = alice["client"].get("/notifications")
    assert before.status_code == 200, before.text
    assert before.json()["unreadCount"] == 0

    reply_response = bob["client"].post(f"/posts/{post_id}/replies", json={"text": "Nice post!"})
    assert reply_response.status_code == 201, reply_response.text
    assert reply_response.json()["content"] == "Nice post!"

    after = alice["client"].get("/notifications")
    assert after.status_code == 200, after.text
    body = after.json()
    assert body["unreadCount"] == 1
    matching = [
        n
        for n in body["notifications"]
        if n["type"] == "reply" and n["actorUsername"] == "bob" and n["postId"] == post_id
    ]
    assert len(matching) == 1


def test_tc140_marking_notifications_as_read_updates_the_unread_count(client: TestClient) -> None:
    alice = _register(client, "alice", "Alice")
    bob = _register(client, "bob", "Bob")
    carol = _register(client, "carol", "Carol")
    dave = _register(client, "dave", "Dave")
    post_id = _post(alice, "Post for notifications")

    follow_response = bob["client"].post(f"/users/{alice['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    like_response = carol["client"].post(f"/posts/{post_id}/like")
    assert like_response.status_code == 200, like_response.text

    reply_response = dave["client"].post(f"/posts/{post_id}/replies", json={"text": "Interesting!"})
    assert reply_response.status_code == 201, reply_response.text

    before = alice["client"].get("/notifications")
    assert before.status_code == 200, before.text
    before_body = before.json()
    assert before_body["unreadCount"] == 3
    assert len(before_body["notifications"]) == 3
    assert all(n["read"] is False for n in before_body["notifications"])

    read_response = alice["client"].post("/notifications/read")
    assert read_response.status_code == 200, read_response.text
    read_body = read_response.json()
    assert read_body["markedRead"] is True
    assert read_body["unreadCount"] == 0

    after = alice["client"].get("/notifications")
    assert after.status_code == 200, after.text
    after_body = after.json()
    assert after_body["unreadCount"] == 0
    assert len(after_body["notifications"]) == 3
    assert all(n["read"] is True for n in after_body["notifications"])


def test_tc142_marking_as_read_with_no_unread_notifications_is_a_no_op(client: TestClient) -> None:
    alice = _register(client, "alice", "Alice")
    bob = _register(client, "bob", "Bob")

    follow_response = bob["client"].post(f"/users/{alice['id']}/follow")
    assert follow_response.status_code in (200, 201), follow_response.text

    first_read = alice["client"].post("/notifications/read")
    assert first_read.status_code == 200, first_read.text
    assert first_read.json()["unreadCount"] == 0

    before = alice["client"].get("/notifications")
    assert before.status_code == 200, before.text
    assert before.json()["unreadCount"] == 0

    second_read = alice["client"].post("/notifications/read")

    assert second_read.status_code == 200, second_read.text
    assert second_read.json()["unreadCount"] == 0
