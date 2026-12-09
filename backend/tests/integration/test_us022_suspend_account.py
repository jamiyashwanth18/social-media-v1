"""Integration tests for US-022: suspend a member's account.

Covers POST /moderation/users/{id}/suspend: an admin or moderator suspends a
member's account, ending that member's active session and blocking further
posting (AC-050, NFR-004); a regular member is refused when attempting to
suspend an account (AC-050, NFR-006); and a suspended member's later sign-in
is refused with a message that states the account is suspended, rather than
the generic invalid-credentials message (AC-051).
"""

from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import strong_password


def _register(client: TestClient, username: str, password: str | None = None) -> dict:
    """Registers a new member with `username` and returns its id, email and a signed-in client."""
    pw = password or strong_password()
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
    return {"id": body["user"]["id"], "username": username, "email": email, "client": signed_in}


def test_tc143_admin_suspends_a_member_ending_sessions_and_blocking_sign_in_posting(
    client: TestClient, admin_client: TestClient
) -> None:
    troll = _register(client, "troll_mike")

    suspend_response = admin_client.post(f"/moderation/users/{troll['id']}/suspend")

    assert suspend_response.status_code == 200, suspend_response.text
    suspend_body = suspend_response.json()
    assert suspend_body["id"] == troll["id"]
    assert suspend_body["suspended"] is True

    me_response = troll["client"].get("/auth/me")
    assert me_response.status_code == 401, me_response.text

    post_response = troll["client"].post("/posts", json={"text": "Trying to post after suspension"})
    assert post_response.status_code == 401, post_response.text


def test_tc144_regular_member_cannot_suspend_an_account(
    client: TestClient, auth_client: TestClient
) -> None:
    troll = _register(client, "troll_mike")

    suspend_response = auth_client.post(f"/moderation/users/{troll['id']}/suspend")

    assert suspend_response.status_code == 403, suspend_response.text

    # The account is unchanged: still active, so its existing session still works.
    me_response = troll["client"].get("/auth/me")
    assert me_response.status_code == 200, me_response.text
    assert me_response.json()["username"] == "troll_mike"


def test_tc146_suspended_members_sign_in_is_refused_with_a_suspension_message(
    client: TestClient, admin_client: TestClient
) -> None:
    pw = "TrollPass1!"
    troll = _register(client, "troll_mike", password=pw)

    suspend_response = admin_client.post(f"/moderation/users/{troll['id']}/suspend")
    assert suspend_response.status_code == 200, suspend_response.text

    login_response = client.post("/auth/login", json={"email": troll["email"], "password": pw})

    assert login_response.status_code == 403, login_response.text
    assert "token" not in login_response.json()
    assert "suspend" in login_response.text.lower()
