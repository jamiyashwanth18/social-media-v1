"""Error codes: one constant per rejection an endpoint of this story returns.

Each pairs the HTTP status with the short, specific message the frontend shows (next to
the field it names, when it names one), so a route's `responses=` and the handler that
later raises the error read the same text from one place.
"""

from dataclasses import dataclass

from fastapi import status


@dataclass(frozen=True)
class ApiError:
    status_code: int
    detail: str


# POST /auth/register (AC-002): the email and the username are checked separately, so
# the visitor is told which one is already in use.
EMAIL_ALREADY_REGISTERED = ApiError(status.HTTP_409_CONFLICT, "This email is already in use.")
USERNAME_ALREADY_REGISTERED = ApiError(status.HTTP_409_CONFLICT, "This username is already in use.")

# POST /auth/register (AC-003, NFR-002): a password that fails the minimum strength rule.
# A blank or missing field is rejected by the request model itself (a 422 FastAPI already
# produces, naming the field), so it needs no separate constant here.
WEAK_PASSWORD = ApiError(
    status.HTTP_422_UNPROCESSABLE_ENTITY,
    "Password does not meet the minimum strength rule.",
)

# POST /auth/login (AC-005, NFR-005): a wrong email and a wrong password get the exact
# same message, so a reader cannot tell which one was wrong; the message itself names
# neither field.
INVALID_CREDENTIALS = ApiError(status.HTTP_401_UNAUTHORIZED, "Invalid credentials.")

# GET /auth/me, POST /auth/logout: no session, or a session token that expired from
# being idle too long, past its absolute lifetime, or already revoked.
NOT_SIGNED_IN = ApiError(status.HTTP_401_UNAUTHORIZED, "Sign in first.")

# GET /users/{username}, GET /users/{username}/posts (AC-011): no account exists with
# this username.
USER_NOT_FOUND = ApiError(status.HTTP_404_NOT_FOUND, "No profile exists for this username.")
