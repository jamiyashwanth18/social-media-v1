"""Integration tests for US-017: delete my own reply.

Covers DELETE /replies/{id}: the owner can delete their own reply and it no longer
appears under the post (AC-040), a second delete of the same reply is refused as
not found, and a member cannot delete another member's reply (AC-041, NFR-006).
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


def test_tc113_owner_deletes_own_reply_and_it_disappears_from_the_list(
    client: TestClient,
) -> None:
    alice = _register(client, "alice1", "Alice")

    post_response = alice.post("/posts", json={"text": "Hello world, this is my first post"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    reply_response = alice.post(f"/posts/{post_id}/replies", json={"text": "Nice post, Alice!"})
    assert reply_response.status_code == 201, reply_response.text
    reply_id = reply_response.json()["id"]

    delete_response = alice.delete(f"/replies/{reply_id}")
    assert delete_response.status_code == 200, delete_response.text

    list_response = alice.get(f"/posts/{post_id}/replies")
    assert list_response.status_code == 200, list_response.text
    replies = list_response.json()["replies"]
    assert all(r["id"] != reply_id for r in replies)


def test_tc115_deleting_an_already_deleted_reply_fails(client: TestClient) -> None:
    alice = _register(client, "alice1", "Alice")

    post_response = alice.post("/posts", json={"text": "Hello world, this is my first post"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    reply_response = alice.post(f"/posts/{post_id}/replies", json={"text": "Nice post, Alice!"})
    assert reply_response.status_code == 201, reply_response.text
    reply_id = reply_response.json()["id"]

    first_delete = alice.delete(f"/replies/{reply_id}")
    assert first_delete.status_code == 200, first_delete.text

    second_delete = alice.delete(f"/replies/{reply_id}")
    assert second_delete.status_code == 404, second_delete.text


def test_tc116_member_cannot_delete_another_members_reply(client: TestClient) -> None:
    alice = _register(client, "alice1", "Alice")
    bob = _register(client, "bob1", "Bob")

    post_response = alice.post("/posts", json={"text": "My thoughts on AI"})
    assert post_response.status_code == 201, post_response.text
    post_id = post_response.json()["id"]

    reply_text = "Interesting take, I disagree though"
    reply_response = bob.post(f"/posts/{post_id}/replies", json={"text": reply_text})
    assert reply_response.status_code == 201, reply_response.text
    reply_id = reply_response.json()["id"]

    delete_response = alice.delete(f"/replies/{reply_id}")
    assert delete_response.status_code == 403, delete_response.text

    list_response = alice.get(f"/posts/{post_id}/replies")
    assert list_response.status_code == 200, list_response.text
    replies = list_response.json()["replies"]
    matching = [r for r in replies if r["id"] == reply_id]
    assert len(matching) == 1
    assert matching[0]["content"] == reply_text
