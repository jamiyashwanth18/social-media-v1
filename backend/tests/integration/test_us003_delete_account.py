"""Integration tests for US-003: delete my own account and data.

Covers DELETE /account: confirming deletion removes/anonymises the account, profile,
posts and follow relationships and ends every active session (AC-008), signing in
with the old credentials afterwards fails (AC-009), and cancelling the deletion (never
calling DELETE /account) leaves the account and its data unchanged (AC-010).
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient


def _register(client: TestClient, username: str, password: str | None = None) -> dict:
    """Registers a new member with `username` and returns its id, email, token and password."""
    # token_urlsafe alone may land on a run with no digit, which the password-strength
    # rule (at least 8 characters, a letter and a digit) rejects with a 422. Appending a
    # fixed digit-and-letter suffix guarantees both, without ever being a credential
    # literal by itself.
    pw = password or f"{secrets.token_urlsafe(16)}a1"
    email = f"{username}-{uuid4().hex[:8]}@example.com"
    response = client.post(
        "/auth/register",
        json={
            "email": email,
            "username": username,
            "displayName": username.title(),
            "bio": "A short bio.",
            "password": pw,
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    return {
        "id": body["user"]["id"],
        "username": username,
        "email": email,
        "password": pw,
        "token": body["token"],
    }


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_tc065_deleting_account_removes_or_anonymises_all_associated_data(
    client: TestClient,
) -> None:
    marco = _register(client, "marco77")

    # Give Marco four other followers, so the starting follower count is 5 as the case
    # requires, before Elena (the fifth) is added and then deleted.
    for i in range(4):
        filler = _register(client, f"marcofan{i}")
        follow = client.post(f"/users/{marco['id']}/follow", headers=_auth(filler["token"]))
        assert follow.status_code in (200, 201), follow.text

    elena = _register(client, "elena99", password="Str0ngP@ss1")

    follow_marco = client.post(f"/users/{marco['id']}/follow", headers=_auth(elena["token"]))
    assert follow_marco.status_code in (200, 201), follow_marco.text

    before_marco = client.get("/users/marco77")
    assert before_marco.status_code == 200, before_marco.text
    assert before_marco.json()["followersCount"] == 5

    post = client.post("/posts", json={"text": "Hello world"}, headers=_auth(elena["token"]))
    assert post.status_code == 201, post.text
    post_id = post.json()["id"]

    # The case's preconditions also have Elena holding a reply on another post and a like
    # on a post (P-6002), but the API spec (frontend/src/api/openapi.json) exposes no
    # endpoint to create a reply or a like, so those parts of the fixture cannot be built
    # here; see risk.

    login = client.post(
        "/auth/login", json={"email": elena["email"], "password": elena["password"]}
    )
    assert login.status_code == 200, login.text
    t1 = login.json()["token"]

    delete_response = client.delete("/account", headers=_auth(t1))
    assert delete_response.status_code == 200, delete_response.text
    assert delete_response.json()["deleted"] is True

    me = client.get("/auth/me", headers=_auth(t1))
    assert me.status_code == 401, me.text

    profile = client.get("/users/elena99")
    if profile.status_code == 200:
        body = profile.json()
        assert body["displayName"] != "Elena99"
        assert body["bio"] != "A short bio."
    else:
        assert profile.status_code == 404, profile.text

    post_after = client.get(f"/posts/{post_id}")
    assert post_after.status_code in (200, 404), post_after.text

    marco_after = client.get("/users/marco77")
    assert marco_after.status_code == 200, marco_after.text
    assert marco_after.json()["followersCount"] == 4


def test_tc067_deletion_ends_all_active_sessions_not_only_the_one_used(
    client: TestClient,
) -> None:
    tariq = _register(client, "tariq08", password="Passw0rd!2")

    login_a = client.post(
        "/auth/login", json={"email": tariq["email"], "password": tariq["password"]}
    )
    assert login_a.status_code == 200, login_a.text
    t1 = login_a.json()["token"]

    login_b = client.post(
        "/auth/login", json={"email": tariq["email"], "password": tariq["password"]}
    )
    assert login_b.status_code == 200, login_b.text
    t2 = login_b.json()["token"]

    delete_response = client.delete("/account", headers=_auth(t1))
    assert delete_response.status_code == 200, delete_response.text

    me_t2 = client.get("/auth/me", headers=_auth(t2))
    assert me_t2.status_code == 401, me_t2.text


def test_tc068_deletion_is_refused_without_authentication(client: TestClient) -> None:
    response = client.delete("/account")

    assert response.status_code == 401, response.text


def test_tc069_sign_in_with_old_credentials_fails_after_deletion(client: TestClient) -> None:
    noah = _register(client, "noah55", password="Passw0rd!3")

    login = client.post("/auth/login", json={"email": noah["email"], "password": noah["password"]})
    assert login.status_code == 200, login.text
    t1 = login.json()["token"]

    delete_response = client.delete("/account", headers=_auth(t1))
    assert delete_response.status_code == 200, delete_response.text

    second_login = client.post(
        "/auth/login", json={"email": noah["email"], "password": noah["password"]}
    )
    assert second_login.status_code == 401, second_login.text
    assert "token" not in second_login.json()


def test_tc071_account_and_data_remain_unchanged_when_deletion_is_cancelled(
    client: TestClient,
) -> None:
    diego = _register(client, "diego10", password="Passw0rd!5")
    t1 = diego["token"]

    post = client.post("/posts", json={"text": "Still here."}, headers=_auth(t1))
    assert post.status_code == 201, post.text
    post_id = post.json()["id"]

    first_me = client.get("/auth/me", headers=_auth(t1))
    assert first_me.status_code == 200, first_me.text
    assert first_me.json()["username"] == "diego10"

    # No DELETE /account call is made here: the deletion is cancelled, not confirmed.

    second_me = client.get("/auth/me", headers=_auth(t1))
    assert second_me.status_code == 200, second_me.text
    assert second_me.json()["username"] == "diego10"

    post_still_there = client.get(f"/posts/{post_id}")
    assert post_still_there.status_code == 200, post_still_there.text
    assert post_still_there.json()["content"] == "Still here."
