"""Post edited marker (US-008): set once the owner edits a post's text (AC-020).

Revision ID: 0006
Revises: 0005
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column(
        "posts",
        sa.Column("edited", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    with op.batch_alter_table("posts") as batch_op:
        batch_op.alter_column("edited", server_default=None)


def downgrade() -> None:
    op.drop_column("posts", "edited")
