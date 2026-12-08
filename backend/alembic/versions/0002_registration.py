"""Registration (US-001): username, display name and bio on users, and a sessions table
for the tokens POST /auth/register and POST /auth/login hand back.

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    # server_default backfills any row a prior deployment already seeded (the bootstrap
    # admin, the smoke user); dropped right after so it never hides a missing value on a
    # later insert, which must always supply its own.
    op.add_column("users", sa.Column("username", sa.String(50), nullable=False, server_default=""))
    op.add_column(
        "users", sa.Column("display_name", sa.String(100), nullable=False, server_default="")
    )
    op.add_column("users", sa.Column("bio", sa.String(280), nullable=False, server_default=""))
    op.alter_column("users", "username", server_default=None)
    op.alter_column("users", "display_name", server_default=None)
    op.alter_column("users", "bio", server_default=None)

    op.create_table(
        "sessions",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("last_active_at", sa.DateTime(), nullable=False),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("revoked_at", sa.DateTime(), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("sessions")
    op.drop_column("users", "bio")
    op.drop_column("users", "display_name")
    op.drop_column("users", "username")
