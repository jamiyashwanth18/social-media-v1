"""Integration tests for US-015: like and unlike a post.

Covers POST /posts/{id}/like and DELETE /posts/{id}/like: liking an unliked post
raises its like count by one and marks it as liked by the caller (AC-035), removing
a like lowers the count by one and the post no longer shows as liked (AC-036), and
liking the same post twice only counts once (AC-037).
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


def _post(author: dict, text: str) -> str:
    response = author["client"].post("/posts", json={"text": text})
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_tc096_like_a_post_not_yet_liked(client: TestClient) -> None:
    diego = _register(client, "diego")
    maria = _register(client, "maria")
    post_id = _post(diego, "POST-2001")
    for _ in range(4):
        other = _register(client, f"liker{uuid4().hex[:6]}")
        like_response = other["client"].post(f"/posts/{post_id}/like")
        assert like_response.status_code == 200, like_response.text

    before = maria["client"].get(f"/posts/{post_id}")
    assert before.status_code == 200, before.text
    assert before.json()["likeCount"] == 4
    assert before.json()["likedByMe"] is False

    like_response = maria["client"].post(f"/posts/{post_id}/like")

    assert like_response.status_code == 200, like_response.text
    assert like_response.json()["likedByMe"] is True

    after = maria["client"].get(f"/posts/{post_id}")
    assert after.status_code == 200, after.text
    assert after.json()["likeCount"] == 5
    assert after.json()["likedByMe"] is True


def test_tc098_like_a_post_that_does_not_exist(client: TestClient) -> None:
    maria = _register(client, "maria")

    response = maria["client"].post("/posts/P-9999/like")

    assert response.status_code == 404, response.text


def test_tc099_like_a_post_without_a_valid_session(client: TestClient) -> None:
    diego = _register(client, "diego")
    maria = _register(client, "maria")
    marco = _register(client, "marco")
    priya = _register(client, "priya")
    post_id = _post(diego, "POST-2008")
    for liker in (maria, marco, priya):
        like_response = liker["client"].post(f"/posts/{post_id}/like")
        assert like_response.status_code == 200, like_response.text

    response = client.post(f"/posts/{post_id}/like")

    assert response.status_code == 401, response.text

    get_response = client.get(f"/posts/{post_id}")
    assert get_response.status_code == 200, get_response.text
    assert get_response.json()["likeCount"] == 3


def test_tc100_remove_a_like_from_a_previously_liked_post(client: TestClient) -> None:
    diego = _register(client, "diego")
    maria = _register(client, "maria")
    post_id = _post(diego, "POST-2003")
    for liker in (
        maria,
        _register(client, f"liker{uuid4().hex[:6]}"),
        _register(client, f"liker{uuid4().hex[:6]}"),
        _register(client, f"liker{uuid4().hex[:6]}"),
        _register(client, f"liker{uuid4().hex[:6]}"),
    ):
        like_response = liker["client"].post(f"/posts/{post_id}/like")
        assert like_response.status_code == 200, like_response.text

    before = maria["client"].get(f"/posts/{post_id}")
    assert before.status_code == 200, before.text
    assert before.json()["likeCount"] == 5
    assert before.json()["likedByMe"] is True

    unlike_response = maria["client"].delete(f"/posts/{post_id}/like")

    assert unlike_response.status_code == 200, unlike_response.text
    assert unlike_response.json()["likedByMe"] is False

    after = maria["client"].get(f"/posts/{post_id}")
    assert after.status_code == 200, after.text
    assert after.json()["likeCount"] == 4
    assert after.json()["likedByMe"] is False


def test_tc102_remove_a_like_that_was_never_given(client: TestClient) -> None:
    diego = _register(client, "diego")
    maria = _register(client, "maria")
    post_id = _post(diego, "POST-2005")
    for _ in range(6):
        other = _register(client, f"liker{uuid4().hex[:6]}")
        like_response = other["client"].post(f"/posts/{post_id}/like")
        assert like_response.status_code == 200, like_response.text

    before = maria["client"].get(f"/posts/{post_id}")
    assert before.status_code == 200, before.text
    assert before.json()["likeCount"] == 6
    assert before.json()["likedByMe"] is False

    unlike_response = maria["client"].delete(f"/posts/{post_id}/like")

    assert unlike_response.status_code == 200, unlike_response.text
    assert unlike_response.json()["likedByMe"] is False

    after = maria["client"].get(f"/posts/{post_id}")
    assert after.status_code == 200, after.text
    assert after.json()["likeCount"] == 6
    assert after.json()["likedByMe"] is False


def test_tc103_remove_a_like_without_a_valid_session(client: TestClient) -> None:
    diego = _register(client, "diego")
    maria = _register(client, "maria")
    marco = _register(client, "marco")
    priya = _register(client, "priya")
    noah = _register(client, "noah")
    post_id = _post(diego, "POST-2009")
    for liker in (maria, marco, priya, noah):
        like_response = liker["client"].post(f"/posts/{post_id}/like")
        assert like_response.status_code == 200, like_response.text

    response = client.delete(f"/posts/{post_id}/like")

    assert response.status_code == 401, response.text

    get_response = client.get(f"/posts/{post_id}")
    assert get_response.status_code == 200, get_response.text
    assert get_response.json()["likeCount"] == 4
    assert get_response.json()["likedByMe"] is False


def test_tc104_liking_the_same_post_twice_counts_only_once(client: TestClient) -> None:
    diego = _register(client, "diego")
    maria = _register(client, "maria")
    other = _register(client, f"liker{uuid4().hex[:6]}")
    post_id = _post(diego, "POST-2006")
    seed_like = other["client"].post(f"/posts/{post_id}/like")
    assert seed_like.status_code == 200, seed_like.text

    first_like = maria["client"].post(f"/posts/{post_id}/like")
    assert first_like.status_code == 200, first_like.text
    assert first_like.json()["likedByMe"] is True

    second_like = maria["client"].post(f"/posts/{post_id}/like")
    assert second_like.status_code == 200, second_like.text
    assert second_like.json()["likedByMe"] is True

    after = maria["client"].get(f"/posts/{post_id}")
    assert after.status_code == 200, after.text
    assert after.json()["likeCount"] == 2
    assert after.json()["likedByMe"] is True
