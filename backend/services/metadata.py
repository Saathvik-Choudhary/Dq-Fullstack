"""Metadata table verification for the DQ app.

Table creation is handled by the /api/setup/initialize endpoint.
This module ensures tables exist before service calls (idempotent DDL).
"""

from backend.config import get_settings
from backend.services.databricks_service import execute_sql

_initialized = False


def ensure_metadata_tables():
    """Create the DQ app metadata tables if they don't exist.
    Skips entirely when Unity Catalog is not configured.
    """
    global _initialized
    if _initialized:
        return
    settings = get_settings()
    if not settings.is_configured or not settings.has_unity_catalog:
        return
    prefix = settings.metadata_prefix

    execute_sql(f"CREATE CATALOG IF NOT EXISTS {settings.dq_catalog}")
    execute_sql(
        f"CREATE SCHEMA IF NOT EXISTS {settings.dq_catalog}.{settings.dq_schema}"
    )

    execute_sql(f"""
        CREATE TABLE IF NOT EXISTS {prefix}.profile_runs (
            run_id STRING, table_full_name STRING, status STRING,
            started_at TIMESTAMP, completed_at TIMESTAMP,
            row_count BIGINT, column_count INT, rules_generated INT,
            duration_seconds DOUBLE, summary_stats STRING, column_profiles STRING
        ) USING DELTA
    """)

    execute_sql(f"""
        CREATE TABLE IF NOT EXISTS {prefix}.quality_rules (
            rule_id STRING, collection_id STRING, table_full_name STRING,
            column_name STRING, rule_name STRING, check_type STRING,
            expression STRING, level STRING, status STRING,
            confidence DOUBLE, created_at TIMESTAMP
        ) USING DELTA
    """)

    execute_sql(f"""
        CREATE TABLE IF NOT EXISTS {prefix}.dq_metrics (
            metric_id STRING, table_full_name STRING, collection_id STRING,
            total_rows BIGINT, valid_rows BIGINT, error_rows BIGINT,
            warning_rows BIGINT, trust_score DOUBLE, rules_evaluated INT,
            rules_passed INT, rules_failed INT, checked_at TIMESTAMP
        ) USING DELTA
    """)

    execute_sql(f"""
        CREATE TABLE IF NOT EXISTS {prefix}.alerts (
            alert_id STRING, table_full_name STRING, alert_type STRING,
            severity STRING, message STRING, created_at TIMESTAMP,
            acknowledged BOOLEAN, assigned_to STRING
        ) USING DELTA
    """)

    _initialized = True
