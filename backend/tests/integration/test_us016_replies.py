"""Integration tests for US-016: reply to a post.

Covers POST /posts/{id}/replies and GET /posts/{id}/replies: a valid plain-text reply
is created and appears under the post with the replying member's username and creation
time (AC-038), and an empty or over-limit reply is rejected (AC-039).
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


def test_tc083_reply_within_limit_is_created_and_appears_in_the_list_with_author_and_time(
    client: TestClient,
) -> None:
    maria = _register(client, "maria_k", "Maria")
    alex = _register(client, "alex99", "Alex")

    post_response = maria.post("/posts", json={"text": "Loving this sunny weather today!"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    reply_text = "Totally agree, perfect for a walk!"
    create_response = alex.post(f"/posts/{post_id}/replies", json={"text": reply_text})

    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert "id" in created and created["id"]

    list_response = alex.get(f"/posts/{post_id}/replies")

    assert list_response.status_code == 200, list_response.text
    replies = list_response.json()["replies"]
    matching = [r for r in replies if r["id"] == created["id"]]
    assert len(matching) == 1
    reply = matching[0]
    assert reply["content"] == reply_text
    assert reply["username"] == "alex99"
    assert "createdAt" in reply and reply["createdAt"]


def test_tc085_empty_reply_is_rejected(client: TestClient) -> None:
    maria = _register(client, "maria_k", "Maria")
    alex = _register(client, "alex99", "Alex")

    post_response = maria.post("/posts", json={"text": "Loving this sunny weather today!"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    response = alex.post(f"/posts/{post_id}/replies", json={"text": ""})

    assert response.status_code == 400, response.text

    list_response = alex.get(f"/posts/{post_id}/replies")
    assert list_response.status_code == 200, list_response.text
    assert list_response.json()["replies"] == []


def test_tc086_reply_over_the_character_limit_is_rejected(client: TestClient) -> None:
    maria = _register(client, "maria_k", "Maria")
    alex = _register(client, "alex99", "Alex")

    post_response = maria.post("/posts", json={"text": "Loving this sunny weather today!"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    too_long = "a" * 1000
    response = alex.post(f"/posts/{post_id}/replies", json={"text": too_long})

    assert response.status_code == 400, response.text

    list_response = alex.get(f"/posts/{post_id}/replies")
    assert list_response.status_code == 200, list_response.text
    assert list_response.json()["replies"] == []
