"""DQX rule management operations."""

import uuid
from datetime import datetime, timezone

from backend.config import get_settings
from backend.services.databricks_service import get_workspace_client, execute_sql
from backend.services.metadata import ensure_metadata_tables


def get_rule_collections() -> list[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return []
    return execute_sql(f"""
        SELECT collection_id, table_full_name,
               MIN(created_at) as created_at, COUNT(*) as total_rules,
               SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted_rules,
               SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_rules,
               SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_rules
        FROM {prefix}.quality_rules GROUP BY collection_id, table_full_name
        ORDER BY MIN(created_at) DESC
    """)


def get_collection_rules(collection_id: str) -> list[dict]:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        return []
    return execute_sql(f"""
        SELECT * FROM {prefix}.quality_rules
        WHERE collection_id = '{collection_id}' ORDER BY column_name, rule_name
    """)


def update_rule_status(rule_id: str, status: str) -> bool:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        raise RuntimeError("Unity Catalog metadata is not configured.")
    execute_sql(f"UPDATE {prefix}.quality_rules SET status = '{status}' WHERE rule_id = '{rule_id}'")
    return True


def accept_all_rules(collection_id: str) -> int:
    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        raise RuntimeError("Unity Catalog metadata is not configured.")
    execute_sql(f"""
        UPDATE {prefix}.quality_rules SET status = 'accepted'
        WHERE collection_id = '{collection_id}' AND status = 'pending'
    """)
    rows = execute_sql(f"""
        SELECT COUNT(*) as cnt FROM {prefix}.quality_rules
        WHERE collection_id = '{collection_id}' AND status = 'accepted'
    """)
    return int(rows[0]["cnt"]) if rows else 0


def apply_quality_checks(collection_id: str, table_full_name: str) -> dict:
    """Apply accepted rules from a collection to a table using DQX engine."""
    from databricks.labs.dqx.engine import DQEngine

    ensure_metadata_tables()
    prefix = get_settings().metadata_prefix
    if not prefix:
        raise RuntimeError("Unity Catalog metadata is not configured.")
    ws = get_workspace_client()

    accepted_rules = execute_sql(f"""
        SELECT * FROM {prefix}.quality_rules
        WHERE collection_id = '{collection_id}' AND status = 'accepted'
    """)
    if not accepted_rules:
        return {"error": "No accepted rules to apply"}

    checks = [
        {"name": r.get("rule_name", ""), "criticality": r.get("level", "error"), "check": r.get("expression", "")}
        for r in accepted_rules
    ]

    dq_engine = DQEngine(ws)
    dq_engine.apply_checks_and_save_in_table(
        input_location=table_full_name, checks=checks,
        output_location=f"{table_full_name}_dq_output",
        quarantine_location=f"{table_full_name}_dq_quarantine",
    )

    metric_rows = execute_sql(f"SELECT COUNT(*) as cnt FROM {table_full_name}_dq_output")
    valid_count = int(metric_rows[0]["cnt"]) if metric_rows else 0
    quarantine_rows = execute_sql(f"SELECT COUNT(*) as cnt FROM {table_full_name}_dq_quarantine")
    error_count = int(quarantine_rows[0]["cnt"]) if quarantine_rows else 0
    total = valid_count + error_count
    trust_score = round((valid_count / total * 10) if total > 0 else 0, 2)

    metric_id = str(uuid.uuid4())[:8]
    now = datetime.now(timezone.utc).isoformat()
    rules_passed = len(accepted_rules) - (1 if error_count > 0 else 0)

    execute_sql(f"""
        INSERT INTO {prefix}.dq_metrics VALUES (
            '{metric_id}', '{table_full_name}', '{collection_id}',
            {total}, {valid_count}, {error_count}, 0,
            {trust_score}, {len(accepted_rules)}, {rules_passed},
            {len(accepted_rules) - rules_passed}, '{now}'
        )
    """)

    return {
        "table_full_name": table_full_name, "total_rows": total,
        "valid_rows": valid_count, "error_rows": error_count,
        "trust_score": trust_score, "rules_evaluated": len(accepted_rules),
        "rules_passed": rules_passed, "rules_failed": len(accepted_rules) - rules_passed,
        "checked_at": now,
    }
