"""Seed data (US-004): a demo member with public posts, so the acceptance tests and a
fresh environment's UI have a profile to view out of the box.

Revision ID: 0004
Revises: 0003
"""

from datetime import UTC, datetime
from uuid import uuid4

import bcrypt
import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | None = None
depends_on: str | None = None

_USERS = sa.table(
    "users",
    sa.column("id", sa.String),
    sa.column("email", sa.String),
    sa.column("username", sa.String),
    sa.column("display_name", sa.String),
    sa.column("bio", sa.String),
    sa.column("password_hash", sa.String),
    sa.column("role", sa.String),
)
_POSTS = sa.table(
    "posts",
    sa.column("id", sa.String),
    sa.column("user_id", sa.String),
    sa.column("content", sa.String),
    sa.column("created_at", sa.DateTime),
)


def upgrade() -> None:
    bind = op.get_bind()
    existing = bind.execute(
        sa.select(_USERS.c.id).where(_USERS.c.username == "luna_writes")
    ).first()
    if existing is not None:
        return
    user_id = str(uuid4())
    now = datetime.now(UTC).replace(tzinfo=None)
    bind.execute(
        _USERS.insert().values(
            id=user_id,
            email="luna_writes@example.com",
            username="luna_writes",
            display_name="Luna Reyes",
            bio="Poet and coffee enthusiast.",
            password_hash=bcrypt.hashpw(uuid4().hex.encode(), bcrypt.gensalt()).decode(),
            role="user",
        )
    )
    bind.execute(
        _POSTS.insert(),
        [
            {
                "id": str(uuid4()),
                "user_id": user_id,
                "content": "Just finished my morning coffee ritual.",
                "created_at": now,
            },
            {
                "id": str(uuid4()),
                "user_id": user_id,
                "content": "New poem up on my blog!",
                "created_at": now,
            },
        ],
    )


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(
        _POSTS.delete().where(
            _POSTS.c.user_id.in_(sa.select(_USERS.c.id).where(_USERS.c.username == "luna_writes"))
        )
    )
    bind.execute(_USERS.delete().where(_USERS.c.username == "luna_writes"))
