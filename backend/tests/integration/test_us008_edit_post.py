"""Integration tests for US-008: edit my own post.

Covers PATCH /posts/{id}: the owner edits their post's text within the limit and it is
marked as edited (AC-020), an over-limit or empty edit is refused and leaves the post
unchanged (AC-020), and a member who is not the post's owner is not permitted to edit
it (AC-021, NFR-006).
"""

from uuid import uuid4

from fastapi.testclient import TestClient


def _unique(local_part: str) -> str:
    """A unique email derived from a case's base address, so reruns never collide."""
    name, domain = local_part.split("@", 1)
    return f"{name}+{uuid4().hex[:8]}@{domain}"


def test_tc053_owner_edits_own_post_within_limit(auth_client: TestClient) -> None:
    original_text = "Had a great day at the park!"
    new_text = "Had a great day at the park! (fixed typo)"

    create_response = auth_client.post("/posts", json={"text": original_text})
    assert create_response.status_code == 201, create_response.text
    post_id = create_response.json()["id"]

    edit_response = auth_client.patch(f"/posts/{post_id}", json={"text": new_text})

    assert edit_response.status_code == 200, edit_response.text
    edited = edit_response.json()
    assert edited["content"] == new_text
    assert edited["edited"] is True

    get_response = auth_client.get(f"/posts/{post_id}")

    assert get_response.status_code == 200, get_response.text
    fetched = get_response.json()
    assert fetched["content"] == new_text
    assert fetched["edited"] is True


def test_tc054_edit_own_post_rejected_when_text_exceeds_the_character_limit(
    auth_client: TestClient,
) -> None:
    original_text = "Had a great day at the park!"
    over_limit_text = "a" * 520

    create_response = auth_client.post("/posts", json={"text": original_text})
    assert create_response.status_code == 201, create_response.text
    post_id = create_response.json()["id"]

    edit_response = auth_client.patch(f"/posts/{post_id}", json={"text": over_limit_text})

    assert edit_response.status_code == 400, edit_response.text

    get_response = auth_client.get(f"/posts/{post_id}")

    assert get_response.status_code == 200, get_response.text
    fetched = get_response.json()
    assert fetched["content"] == original_text
    assert fetched["edited"] is False


def test_tc055_edit_own_post_rejected_when_new_text_is_empty(auth_client: TestClient) -> None:
    original_text = "Had a great day at the park!"

    create_response = auth_client.post("/posts", json={"text": original_text})
    assert create_response.status_code == 201, create_response.text
    post_id = create_response.json()["id"]

    edit_response = auth_client.patch(f"/posts/{post_id}", json={"text": ""})

    assert edit_response.status_code == 400, edit_response.text

    get_response = auth_client.get(f"/posts/{post_id}")

    assert get_response.status_code == 200, get_response.text
    fetched = get_response.json()
    assert fetched["content"] == original_text
    assert fetched["edited"] is False


def test_tc057_non_owner_cannot_edit_another_members_post(
    auth_client: TestClient, client: TestClient
) -> None:
    original_text = "Had a great day at the park!"

    create_response = auth_client.post("/posts", json={"text": original_text})
    assert create_response.status_code == 201, create_response.text
    post_id = create_response.json()["id"]

    # Bob: a second member, registered and signed in separately from the post's owner.
    bob_email = _unique("bob@example.com")
    bob_password = "Str0ngP@ssBob"
    register_response = client.post(
        "/auth/register",
        json={
            "email": bob_email,
            "username": f"bob_{uuid4().hex[:8]}",
            "displayName": "Bob",
            "bio": "Just here to read posts.",
            "password": bob_password,
        },
    )
    assert register_response.status_code == 201, register_response.text
    bob_client = client
    bob_client.headers["Authorization"] = f"Bearer {register_response.json()['token']}"

    edit_response = bob_client.patch(f"/posts/{post_id}", json={"text": "Hijacked text"})

    assert edit_response.status_code == 403, edit_response.text

    get_response = auth_client.get(f"/posts/{post_id}")

    assert get_response.status_code == 200, get_response.text
    fetched = get_response.json()
    assert fetched["content"] == original_text
    assert fetched["edited"] is False
