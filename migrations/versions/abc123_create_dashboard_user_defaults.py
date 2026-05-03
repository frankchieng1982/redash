"""Create dashboard user defaults table.

Revision ID: abc123_create_dashboard_user_defaults
Revises: 89bc7873a3e0
Create Date: 2026-05-03 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "abc123_create_dashboard_user_defaults"
down_revision = "89bc7873a3e0"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "dashboard_user_defaults",
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("org_id", sa.Integer(), nullable=False),
        sa.Column("dashboard_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("parameters", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.ForeignKeyConstraint(["dashboard_id"], ["dashboards.id"]),
        sa.ForeignKeyConstraint(["org_id"], ["organizations.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("dashboard_id", "user_id", name="unique_dashboard_user_defaults"),
    )
    op.create_index(
        "dashboard_user_defaults_dashboard_id_user_id",
        "dashboard_user_defaults",
        ["dashboard_id", "user_id"],
        unique=False,
    )


def downgrade():
    op.drop_index("dashboard_user_defaults_dashboard_id_user_id", table_name="dashboard_user_defaults")
    op.drop_table("dashboard_user_defaults")
