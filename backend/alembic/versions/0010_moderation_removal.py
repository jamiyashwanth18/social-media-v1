"""Moderation removal (US-021): a reported post removed by an admin/moderator is
hidden everywhere, and its report is marked resolved (AC-049).

Revision ID: 0011
Revises: 0010
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    with op.batch_alter_table("posts") as batch_op:
        batch_op.add_column(
            sa.Column("removed", sa.Boolean(), nullable=False, server_default=sa.false())
        )
    with op.batch_alter_table("posts") as batch_op:
        batch_op.alter_column("removed", server_default=None)

    with op.batch_alter_table("reports") as batch_op:
        batch_op.add_column(
            sa.Column("resolved", sa.Boolean(), nullable=False, server_default=sa.false())
        )
    with op.batch_alter_table("reports") as batch_op:
        batch_op.alter_column("resolved", server_default=None)


def downgrade() -> None:
    with op.batch_alter_table("reports") as batch_op:
        batch_op.drop_column("resolved")
    with op.batch_alter_table("posts") as batch_op:
        batch_op.drop_column("removed")
