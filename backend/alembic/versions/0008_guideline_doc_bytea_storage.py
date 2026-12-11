"""Add nullable BYTEA file_content column to brand_guideline_documents.

Revision ID: 0008_guideline_doc_bytea_storage
Revises: 0007_content_approvals
Create Date: 2026-12-11 23:12:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0008_guideline_doc_bytea_storage"
down_revision: Union[str, None] = "0007_content_approvals"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "brand_guideline_documents",
        sa.Column("file_content", sa.LargeBinary(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("brand_guideline_documents", "file_content")
