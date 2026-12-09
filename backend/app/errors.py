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

# POST /users/{id}/follow (AC-027): a member attempts to follow their own profile.
SELF_FOLLOW_NOT_ALLOWED = ApiError(
    status.HTTP_400_BAD_REQUEST, "You cannot follow your own profile."
)

# DELETE /users/{id}/follow (AC-028): the caller is not currently following the target,
# so there is no relationship to remove.
NOT_FOLLOWING = ApiError(status.HTTP_400_BAD_REQUEST, "You are not following this member.")

# POST /posts (AC-018, AC-019): the submitted text is empty, or longer than the ~500
# character limit. Checked in the route body, not as a Field constraint, so each gets
# its own message and a 400 rather than the generic 422.
EMPTY_POST_TEXT = ApiError(status.HTTP_400_BAD_REQUEST, "Enter some text for your post.")
POST_TEXT_TOO_LONG = ApiError(
    status.HTTP_400_BAD_REQUEST, "Post text exceeds the 500 character limit."
)

# GET /posts/{id} (AC-017): no post exists with this id.
POST_NOT_FOUND = ApiError(status.HTTP_404_NOT_FOUND, "No post exists with this id.")

# PATCH /posts/{id} (AC-021, NFR-006): the signed-in member is not this post's owner.
POST_EDIT_NOT_PERMITTED = ApiError(
    status.HTTP_403_FORBIDDEN, "You are not permitted to edit this post."
)

# DELETE /posts/{id} (AC-023, NFR-006): the signed-in member is not this post's owner.
POST_DELETE_NOT_PERMITTED = ApiError(
    status.HTTP_403_FORBIDDEN, "You are not permitted to delete this post."
)

# POST /posts/{id}/replies (AC-039): the submitted reply text is empty, or longer than
# the character limit. Checked in the route body, not as a Field constraint, so each gets
# its own message and a 400 rather than the generic 422.
EMPTY_REPLY_TEXT = ApiError(status.HTTP_400_BAD_REQUEST, "Enter some text for your reply.")
REPLY_TEXT_TOO_LONG = ApiError(
    status.HTTP_400_BAD_REQUEST, "Reply text exceeds the 300 character limit."
)

# DELETE /replies/{id} (AC-040, AC-041): no reply exists with this id, or the signed-in
# member is not this reply's owner.
REPLY_NOT_FOUND = ApiError(status.HTTP_404_NOT_FOUND, "No reply exists with this id.")
REPLY_DELETE_NOT_PERMITTED = ApiError(
    status.HTTP_403_FORBIDDEN, "You are not permitted to delete this reply."
)

# POST /posts/{id}/report (AC-045): no post exists with this id. Reuses POST_NOT_FOUND's
# status and message; no separate constant is needed.

# GET /moderation/reports, POST /moderation/posts/{id}/remove, POST
# /moderation/users/{id}/suspend (AC-048, AC-049, AC-050, NFR-006): the signed-in
# member is neither an admin nor a moderator.
MODERATION_ACCESS_FORBIDDEN = ApiError(
    status.HTTP_403_FORBIDDEN, "Only admins and moderators may access the moderation queue."
)

# POST /moderation/posts/{id}/remove (AC-049): no post exists with this id. Reuses
# POST_NOT_FOUND's status and message; no separate constant is needed.

# POST /moderation/users/{id}/suspend (AC-050): no user exists with this id. Reuses
# USER_NOT_FOUND's status and message; no separate constant is needed.

# POST /auth/login (US-022, AC-051): the account belongs to a member whose account has
# been suspended; refused even with the correct password, and with its own message
# rather than the generic INVALID_CREDENTIALS.
ACCOUNT_SUSPENDED = ApiError(status.HTTP_403_FORBIDDEN, "This account has been suspended.")
