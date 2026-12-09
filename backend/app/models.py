"""SQLAlchemy models: one class per entity in the approved data model."""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    username: Mapped[str] = mapped_column(String(50), nullable=False)
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    bio: Mapped[str] = mapped_column(String(280), nullable=False, default="")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    suspended: Mapped[bool] = mapped_column(Boolean(), nullable=False, default=False)


class UserSession(Base):
    """A signed-in session (US-001). The raw token POST /auth/register and POST
    /auth/login hand back is never stored: only its SHA-256 hash, in `token_hash`, so a
    leaked row cannot be replayed as a bearer token. `last_active_at` slides forward on
    every call that uses the token (app/auth.py's `current_user`); once it falls more
    than the idle timeout behind, or `expires_at` passes, the session is no longer
    signed in.
    """

    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)
    last_active_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(), nullable=True)


class Post(Base):
    """One member's post (US-004): plain text, shown on their public profile."""

    __tablename__ = "posts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    content: Mapped[str] = mapped_column(String(2000), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)
    edited: Mapped[bool] = mapped_column(Boolean(), nullable=False, default=False)
    removed: Mapped[bool] = mapped_column(Boolean(), nullable=False, default=False)


class Reply(Base):
    """One member's reply to a post (US-016): plain text, shown under that post."""

    __tablename__ = "replies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    post_id: Mapped[str] = mapped_column(String(36), ForeignKey("posts.id"), nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    content: Mapped[str] = mapped_column(String(300), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)


class Follow(Base):
    """One member following another (US-005): `follower_id` follows `followed_id`.
    Counted fresh on every profile request (AC-013, AC-014), so a follow or unfollow
    is reflected the moment the profile reloads.
    """

    __tablename__ = "follows"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    follower_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    followed_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)


class Like(Base):
    """One member's like of a post (US-015): `user_id` has liked `post_id`. Unique per
    pair, so liking the same post twice only ever records one row (AC-037); the post's
    like count and whether the caller is among its likers are both counted fresh from
    this table (AC-035, AC-036).
    """

    __tablename__ = "likes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    post_id: Mapped[str] = mapped_column(String(36), ForeignKey("posts.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)

    __table_args__ = (UniqueConstraint("user_id", "post_id", name="uq_likes_user_post"),)


class Notification(Base):
    """One in-app notification for `recipient_id` (US-018): `actor_id` followed them
    (`type` `"follow"`, AC-042), or liked or replied to their post `post_id` (`type`
    `"like"` or `"reply"`, AC-043). `read` flips to `True` once the recipient marks
    their notifications as read (AC-044).
    """

    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    recipient_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    actor_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    type: Mapped[str] = mapped_column(String(20), nullable=False)
    post_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("posts.id"), nullable=True)
    read: Mapped[bool] = mapped_column(Boolean(), nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)


class Report(Base):
    """One member's report of a post (US-019): `user_id` has reported `post_id`, with an
    optional `reason`. Unique per pair, so reporting the same post twice only ever
    records one row in the moderation queue (AC-046).
    """

    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    post_id: Mapped[str] = mapped_column(String(36), ForeignKey("posts.id"), nullable=False)
    reason: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False)
    resolved: Mapped[bool] = mapped_column(Boolean(), nullable=False, default=False)

    __table_args__ = (UniqueConstraint("user_id", "post_id", name="uq_reports_user_post"),)
