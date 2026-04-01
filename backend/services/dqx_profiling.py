"""DQX profiling operations."""

import uuid
import json
from datetime import datetime, timezone
from typing import Optional

from backend.config import get_settings
from backend.services.databricks_service import get_workspace_client, execute_sql
from backend.services.metadata import ensure_metadata_tables


def profile_table(table_full_name: str, sample_fraction: float = 0.3, limit: int = 1000) -> dict:
    """Profile a table using DQX and store results."""
    from databricks.labs.dqx.profiler.profiler import DQProfiler
    from databricks.labs.dqx.profiler.generator import DQGenerator
    from databricks.labs.dqx.config import InputConfig

    ensure_metadata_tables()
    settings = get_settings()
    prefix = settings.metadata_prefix
    if not prefix:
        raise RuntimeError(
            "Unity Catalog metadata is not configured. "
            "Run setup with catalog/schema to enable profiling."
        )
    ws = get_workspace_client()
    run_id = str(uuid.uuid4())[:8]
    started_at = datetime.now(timezone.utc)

    execute_sql(f"""
        INSERT INTO {prefix}.profile_runs VALUES (
            '{run_id}', '{table_full_name}', 'running',
            '{started_at.isoformat()}', NULL, 0, 0, 0, 0, '', ''
        )
    """)

    try:
        profiler = DQProfiler(ws)
        summary_stats, profiles = profiler.profile_table(
            input_config=InputConfig(location=table_full_name),
            options={"sample_fraction": sample_fraction, "limit": limit},
        )

        generator = DQGenerator(ws)
        checks = generator.generate_dq_rules(profiles)

        collection_id = f"col-{run_id}"
        rules_generated = len(checks) if checks else 0

        if checks:
            _store_generated_rules(checks, collection_id, table_full_name, prefix, started_at)

        completed_at = datetime.now(timezone.utc)
        duration = (completed_at - started_at).total_seconds()
        col_profiles = _build_column_profiles(summary_stats)
        col_count = len(col_profiles)
        row_count = col_profiles[0]["count"] if col_profiles else 0

        execute_sql(f"""
            UPDATE {prefix}.profile_runs SET
                status = 'completed', completed_at = '{completed_at.isoformat()}',
                row_count = {row_count}, column_count = {col_count},
                rules_generated = {rules_generated}, duration_seconds = {duration},
                summary_stats = '{json.dumps(summary_stats) if summary_stats else ""}',
                column_profiles = '{json.dumps(col_profiles)}'
            WHERE run_id = '{run_id}'
        """)

        return {
            "run_id": run_id, "table_full_name": table_full_name,
            "status": "completed", "started_at": started_at.isoformat(),
            "completed_at": completed_at.isoformat(), "row_count": row_count,
            "column_count": col_count, "rules_generated": rules_generated,
            "duration_seconds": duration, "column_profiles": col_profiles,
            "collection_id": collection_id,
        }
    except Exception as e:
        completed_at = datetime.now(timezone.utc)
        duration = (completed_at - started_at).total_seconds()
        execute_sql(f"""
            UPDATE {prefix}.profile_runs SET status = 'failed',
                completed_at = '{completed_at.isoformat()}', duration_seconds = {duration}
            WHERE run_id = '{run_id}'
        """)
        raise RuntimeError(f"Profiling failed for {table_full_name}: {e}") from e


def _store_generated_rules(checks, collection_id, table_full_name, prefix, created_at):
    for check in checks:
        rule_id = str(uuid.uuid4())[:8]
        col_name = check.get("col_name", check.get("column", ""))
        rule_name = check.get("name", check.get("check", ""))
        expression = check.get("check_func", check.get("expression", ""))
        if callable(expression):
            expression = str(rule_name)
        execute_sql(f"""
            INSERT INTO {prefix}.quality_rules VALUES (
                '{rule_id}', '{collection_id}', '{table_full_name}',
                '{col_name}', '{rule_name}', 'error',
                '{expression}', 'error', 'pending', NULL,
                '{created_at.isoformat()}'
            )
        """)


def _build_column_profiles(summary_stats) -> list[dict]:
    col_profiles = []
    if summary_stats:
        for col_name, stats in summary_stats.items():
            col_profiles.append({
                "column_name": col_name,
                "count": stats.get("count", 0),
                "count_non_null": stats.get("count_non_null", 0),
                "count_null": stats.get("count_null", 0),
                "mean": stats.get("mean"),
                "stddev": stats.get("stddev"),
                "min_value": str(stats.get("min", "")) if stats.get("min") is not None else None,
                "max_value": str(stats.get("max", "")) if stats.get("max") is not None else None,
            })
    return col_profiles


def get_profile_runs(time_filter: str = "30d") -> list[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return []
    days = {"24h": "1", "7d": "7", "30d": "30"}.get(time_filter, "30")
    return execute_sql(f"""
        SELECT run_id, table_full_name, status, started_at, completed_at,
               row_count, column_count, rules_generated, duration_seconds
        FROM {prefix}.profile_runs
        WHERE started_at >= dateadd(DAY, -{days}, current_timestamp())
        ORDER BY started_at DESC
    """)


def get_profile_run_detail(run_id: str) -> Optional[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return None
    rows = execute_sql(f"SELECT * FROM {prefix}.profile_runs WHERE run_id = '{run_id}'")
    if not rows:
        return None
    run = rows[0]
    col_profiles = []
    if run.get("column_profiles"):
        try:
            col_profiles = json.loads(run["column_profiles"])
        except (json.JSONDecodeError, TypeError):
            pass
    collection_id = f"col-{run_id}"
    rules = execute_sql(f"""
        SELECT * FROM {prefix}.quality_rules WHERE collection_id = '{collection_id}' ORDER BY column_name
    """)
    return {**run, "column_profiles": col_profiles, "rules": rules, "collection_id": collection_id}
