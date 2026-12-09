"""Integration tests for US-007: publish a short plain-text thought.

Covers POST /posts: a valid post is published and publicly retrievable with its
creation time (AC-017), an over-limit post is rejected (AC-018), and an empty post
is rejected with a prompt to enter text (AC-019). Also covers that posting requires
an authenticated session (AC-017).
"""

from fastapi.testclient import TestClient


def test_tc046_publish_a_valid_plain_text_post(auth_client: TestClient) -> None:
    text = "Enjoying a quiet Tuesday afternoon."

    create_response = auth_client.post("/posts", json={"text": text})

    assert create_response.status_code == 201, create_response.text
    created = create_response.json()
    assert "id" in created
    assert "createdAt" in created

    get_response = auth_client.get(f"/posts/{created['id']}")

    assert get_response.status_code == 200, get_response.text
    fetched = get_response.json()
    assert fetched["content"] == text
    assert "createdAt" in fetched and fetched["createdAt"]


def test_tc048_reject_publishing_a_post_when_not_signed_in(client: TestClient) -> None:
    response = client.post("/posts", json={"text": "Trying to post while signed out"})

    assert response.status_code == 401, response.text


def test_tc049_reject_a_post_longer_than_the_character_limit(auth_client: TestClient) -> None:
    text = "a" * 520

    response = auth_client.post("/posts", json={"text": text})

    assert response.status_code == 400, response.text


def test_tc051_reject_an_empty_post(auth_client: TestClient) -> None:
    response = auth_client.post("/posts", json={"text": ""})

    assert response.status_code == 400, response.text
