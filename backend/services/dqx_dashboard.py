"""Dashboard aggregation and alert operations."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from backend.config import get_settings
from backend.services.databricks_service import execute_sql
from backend.services.metadata import ensure_metadata_tables


def get_dashboard_summary() -> dict:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return {
            "total_tables_monitored": 0, "global_trust_score": 0.0,
            "total_profile_runs": 0, "active_rules": 0,
            "total_alerts": 0, "tables_at_risk": 0,
        }

    tables_row = execute_sql(f"SELECT COUNT(DISTINCT table_full_name) as cnt FROM {prefix}.profile_runs")
    runs_row = execute_sql(f"SELECT COUNT(*) as cnt FROM {prefix}.profile_runs")
    rules_row = execute_sql(f"SELECT COUNT(*) as cnt FROM {prefix}.quality_rules WHERE status = 'accepted'")
    alerts_row = execute_sql(f"SELECT COUNT(*) as cnt FROM {prefix}.alerts WHERE acknowledged = false")
    score_row = execute_sql(f"SELECT AVG(trust_score) as avg_score FROM {prefix}.dq_metrics")
    risk_row = execute_sql(f"SELECT COUNT(DISTINCT table_full_name) as cnt FROM {prefix}.dq_metrics WHERE trust_score < 7.0")

    return {
        "total_tables_monitored": int(tables_row[0]["cnt"]) if tables_row else 0,
        "global_trust_score": round(float(score_row[0]["avg_score"] or 0), 2) if score_row else 0.0,
        "total_profile_runs": int(runs_row[0]["cnt"]) if runs_row else 0,
        "active_rules": int(rules_row[0]["cnt"]) if rules_row else 0,
        "total_alerts": int(alerts_row[0]["cnt"]) if alerts_row else 0,
        "tables_at_risk": int(risk_row[0]["cnt"]) if risk_row else 0,
    }


def get_quality_trends(days: int = 30) -> list[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return []
    return execute_sql(f"""
        SELECT DATE(checked_at) as date, AVG(trust_score) as trust_score,
               COUNT(DISTINCT table_full_name) as tables_checked
        FROM {prefix}.dq_metrics
        WHERE checked_at >= dateadd(DAY, -{days}, current_timestamp())
        GROUP BY DATE(checked_at) ORDER BY date
    """)


def get_at_risk_tables() -> list[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return []
    return execute_sql(f"""
        SELECT table_full_name, trust_score, error_rows, total_rows, checked_at
        FROM {prefix}.dq_metrics
        WHERE (table_full_name, checked_at) IN (
            SELECT table_full_name, MAX(checked_at) FROM {prefix}.dq_metrics GROUP BY table_full_name
        ) ORDER BY trust_score ASC LIMIT 10
    """)


def get_alerts(acknowledged: Optional[bool] = None) -> list[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return []
    where = ""
    if acknowledged is not None:
        where = f"WHERE acknowledged = {str(acknowledged).lower()}"
    return execute_sql(f"SELECT * FROM {prefix}.alerts {where} ORDER BY created_at DESC")


def acknowledge_alert(alert_id: str) -> bool:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        raise RuntimeError("Unity Catalog metadata is not configured.")
    execute_sql(f"UPDATE {prefix}.alerts SET acknowledged = true WHERE alert_id = '{alert_id}'")
    return True


def assign_alert(alert_id: str, assigned_to: str) -> bool:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        raise RuntimeError("Unity Catalog metadata is not configured.")
    execute_sql(f"UPDATE {prefix}.alerts SET assigned_to = '{assigned_to}' WHERE alert_id = '{alert_id}'")
    return True


def generate_alerts_from_metrics():
    """Check latest metrics and generate alerts for quality drops."""
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return
    low_score_tables = execute_sql(f"""
        SELECT table_full_name, trust_score, checked_at FROM {prefix}.dq_metrics
        WHERE trust_score < 7.0 AND checked_at >= dateadd(HOUR, -24, current_timestamp())
    """)
    for row in low_score_tables:
        alert_id = str(uuid.uuid4())[:8]
        now = datetime.now(timezone.utc).isoformat()
        table_name = row["table_full_name"]
        score = row["trust_score"]
        severity = "critical" if float(score) < 5.0 else "warning"
        execute_sql(f"""
            INSERT INTO {prefix}.alerts VALUES (
                '{alert_id}', '{table_name}', 'quality_drop', '{severity}',
                'Trust score dropped to {score} for {table_name}', '{now}', false, NULL
            )
        """)
