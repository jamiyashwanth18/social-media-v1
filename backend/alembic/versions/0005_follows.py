"""Follows (US-005): one member following another, counted fresh on every profile
request for the follower and following counts (AC-013, AC-014).

Revision ID: 0005
Revises: 0004
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "follows",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("follower_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("followed_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("follower_id", "followed_id", name="uq_follows_follower_followed"),
    )


def downgrade() -> None:
    op.drop_table("follows")
