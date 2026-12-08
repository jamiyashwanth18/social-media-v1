"""Integration tests for US-001: register with email and password.

Covers POST /auth/register and GET /auth/me: successful registration (AC-001),
duplicate email/username rejection (AC-002), and weak password/blank field
rejection (AC-003).
"""

from uuid import uuid4

from fastapi.testclient import TestClient


def _unique(local_part: str) -> str:
    """A unique email derived from a case's base address, so reruns never collide."""
    name, domain = local_part.split("@", 1)
    return f"{name}+{uuid4().hex[:8]}@{domain}"


def test_tc015_successful_registration_creates_account_and_signs_in(client: TestClient) -> None:
    email = _unique("mia.rivera@example.com")
    strong_value = "Str0ngP@ss2026"
    payload = {
        "email": email,
        "username": f"mia_rivera_{uuid4().hex[:8]}",
        "displayName": "Mia Rivera",
        "bio": "Coffee enthusiast and weekend hiker.",
        "password": strong_value,
    }

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 201, response.text
    body = response.json()
    assert "token" in body
    assert body["token"]
    raw = response.text
    assert strong_value not in raw

    token = body["token"]
    assert body["user"]["username"] == payload["username"]
    assert body["user"]["displayName"] == "Mia Rivera"

    client.headers["Authorization"] = f"Bearer {token}"
    me_response = client.get("/auth/me")

    assert me_response.status_code == 200, me_response.text
    assert strong_value not in me_response.text


def test_tc017_registration_rejected_for_already_used_email(client: TestClient) -> None:
    email = _unique("olivia.b@example.com")
    good_value = "GoodP@ss123"
    original = {
        "email": email,
        "username": f"olivia_b_{uuid4().hex[:8]}",
        "displayName": "Olivia B",
        "bio": "Writer",
        "password": good_value,
    }
    first = client.post("/auth/register", json=original)
    assert first.status_code == 201, first.text

    new_username = f"new_olivia2_{uuid4().hex[:8]}"
    duplicate = {
        "email": email,
        "username": new_username,
        "displayName": "Olivia B",
        "bio": "Writer",
        "password": good_value,
    }
    response = client.post("/auth/register", json=duplicate)

    assert response.status_code == 409, response.text
    assert "email" in response.text.lower()
    assert "already" in response.text.lower() or "use" in response.text.lower()

    # The original account is unaffected: it can still sign in with its own password.
    login_check = client.post("/auth/login", json={"email": email, "password": good_value})
    assert login_check.status_code == 200, login_check.text

    # No account was created for the rejected submission: that username is still free.
    register_free = client.post(
        "/auth/register",
        json={**duplicate, "email": _unique("olivia.other@example.com")},
    )
    assert register_free.status_code == 201, register_free.text


def test_tc018_registration_rejected_for_already_used_username(client: TestClient) -> None:
    username = f"daniel_t_{uuid4().hex[:8]}"
    good_value = "GoodP@ss123"
    original = {
        "email": _unique("daniel.original@example.com"),
        "username": username,
        "displayName": "Daniel T",
        "bio": "Runner",
        "password": good_value,
    }
    first = client.post("/auth/register", json=original)
    assert first.status_code == 201, first.text

    new_email = _unique("daniel.new@example.com")
    duplicate = {
        "email": new_email,
        "username": username,
        "displayName": "Daniel T",
        "bio": "Runner",
        "password": good_value,
    }
    response = client.post("/auth/register", json=duplicate)

    assert response.status_code == 409, response.text
    assert "username" in response.text.lower()
    assert "already" in response.text.lower() or "use" in response.text.lower()

    # No account was created with the new email: registering it fresh must still work.
    fresh_username = f"daniel_fresh_{uuid4().hex[:8]}"
    fresh = client.post(
        "/auth/register",
        json={**duplicate, "username": fresh_username},
    )
    assert fresh.status_code == 201, fresh.text


def test_tc020_registration_rejected_for_weak_password(client: TestClient) -> None:
    weak_value = "12345"
    email = _unique("liam.ortiz@example.com")
    payload = {
        "email": email,
        "username": f"liam_ortiz_{uuid4().hex[:8]}",
        "displayName": "Liam Ortiz",
        "bio": "Chef",
        "password": weak_value,
    }

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 422, response.text
    assert "password" in response.text.lower()

    me_check = client.post("/auth/login", json={"email": email, "password": weak_value})
    assert me_check.status_code in (401, 422)


def test_tc021_registration_rejected_for_missing_required_field(client: TestClient) -> None:
    email = _unique("sofia.m@example.com")
    strong_value = "Str0ngP@ss2026"
    payload = {
        "email": email,
        "username": "",
        "displayName": "Sofia M",
        "bio": "Artist",
        "password": strong_value,
    }

    response = client.post("/auth/register", json=payload)

    assert response.status_code == 422, response.text
    assert "username" in response.text.lower()

    me_check = client.post("/auth/login", json={"email": email, "password": strong_value})
    assert me_check.status_code == 401
