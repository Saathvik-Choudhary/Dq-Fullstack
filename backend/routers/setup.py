from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from backend.config import get_settings, save_runtime_config

router = APIRouter(prefix="/api/setup", tags=["setup"])


class SetupStatusResponse(BaseModel):
    configured: bool
    warehouse_id: str
    dq_catalog: str
    dq_schema: str
    databricks_host: str
    has_credentials: bool
    has_unity_catalog: bool


class TestConnectionRequest(BaseModel):
    warehouse_id: str


class InitializeRequest(BaseModel):
    warehouse_id: str
    dq_catalog: Optional[str] = ""
    dq_schema: Optional[str] = ""


class InitializeResponse(BaseModel):
    success: bool
    catalog_created: Optional[str] = ""
    schema_created: Optional[str] = ""
    tables_created: list[str] = []
    message: str


@router.get("/status", response_model=SetupStatusResponse)
def get_setup_status():
    """Check whether the app has been configured."""
    settings = get_settings()
    has_creds = bool(
        settings.databricks_token
        or settings.databricks_host
    )
    return SetupStatusResponse(
        configured=settings.is_configured,
        warehouse_id=settings.warehouse_id,
        dq_catalog=settings.dq_catalog,
        dq_schema=settings.dq_schema,
        databricks_host=settings.databricks_host or "(auto-detected)",
        has_credentials=has_creds,
        has_unity_catalog=settings.has_unity_catalog,
    )


@router.post("/skip")
def skip_setup():
    """Mark app as configured with defaults so the UI is accessible for testing."""
    settings = get_settings()
    if settings.is_production:
        raise HTTPException(
            status_code=403,
            detail="Skip setup is disabled in production.",
        )
    save_runtime_config({
        "warehouse_id": settings.warehouse_id or "skip-testing",
        "dq_catalog": settings.dq_catalog or "",
        "dq_schema": settings.dq_schema or "",
        "initialized": True,
    })
    return {"success": True, "message": "Setup skipped. Using default configuration."}


@router.post("/test-connection")
def test_connection(request: TestConnectionRequest):
    """Verify the Databricks connection and SQL warehouse access."""
    from backend.services.databricks_service import get_workspace_client

    try:
        w = get_workspace_client()
        current_user = w.current_user.me()
        user_name = current_user.user_name or current_user.display_name or "unknown"
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Databricks authentication failed: {e}",
        )

    try:
        result = w.statement_execution.execute_statement(
            warehouse_id=request.warehouse_id,
            statement="SELECT 1 AS health_check",
            wait_timeout="15s",
        )
        if not result.result or not result.result.data_array:
            raise HTTPException(
                status_code=400,
                detail="SQL Warehouse returned no results. Check warehouse ID.",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"SQL Warehouse connection failed: {e}",
        )

    catalogs = []
    try:
        for c in w.catalogs.list():
            catalogs.append(c.name)
    except Exception:
        try:
            rows = w.statement_execution.execute_statement(
                warehouse_id=request.warehouse_id,
                statement="SHOW CATALOGS",
                wait_timeout="15s",
            )
            if rows.result and rows.result.data_array:
                for row in rows.result.data_array:
                    if row and row[0]:
                        catalogs.append(row[0])
        except Exception:
            pass

    return {
        "success": True,
        "user": user_name,
        "warehouse_accessible": True,
        "available_catalogs": catalogs[:50],
    }


@router.post("/initialize", response_model=InitializeResponse)
def initialize_app(request: InitializeRequest):
    """Persist warehouse config. If Unity Catalog details are provided,
    also create the metadata catalog, schema, and tables."""
    from backend.services.databricks_service import get_workspace_client

    w = get_workspace_client()
    tables_created: list[str] = []
    use_uc = bool(request.dq_catalog and request.dq_schema)
    prefix = f"{request.dq_catalog}.{request.dq_schema}" if use_uc else ""

    try:
        w.statement_execution.execute_statement(
            warehouse_id=request.warehouse_id,
            statement="SELECT 1",
            wait_timeout="10s",
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Warehouse unreachable: {e}")

    if use_uc:
        def _run(sql: str):
            w.statement_execution.execute_statement(
                warehouse_id=request.warehouse_id,
                statement=sql,
                wait_timeout="30s",
            )

        try:
            _run(f"CREATE CATALOG IF NOT EXISTS {request.dq_catalog}")
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to create catalog '{request.dq_catalog}': {e}. "
                       "Ensure the service principal has CREATE CATALOG privilege.",
            )

        try:
            _run(f"CREATE SCHEMA IF NOT EXISTS {prefix}")
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to create schema '{prefix}': {e}",
            )

        table_ddls = {
            "profile_runs": f"""
                CREATE TABLE IF NOT EXISTS {prefix}.profile_runs (
                    run_id STRING, table_full_name STRING, status STRING,
                    started_at TIMESTAMP, completed_at TIMESTAMP,
                    row_count BIGINT, column_count INT, rules_generated INT,
                    duration_seconds DOUBLE, summary_stats STRING, column_profiles STRING
                ) USING DELTA
            """,
            "quality_rules": f"""
                CREATE TABLE IF NOT EXISTS {prefix}.quality_rules (
                    rule_id STRING, collection_id STRING, table_full_name STRING,
                    column_name STRING, rule_name STRING, check_type STRING,
                    expression STRING, level STRING, status STRING,
                    confidence DOUBLE, created_at TIMESTAMP
                ) USING DELTA
            """,
            "dq_metrics": f"""
                CREATE TABLE IF NOT EXISTS {prefix}.dq_metrics (
                    metric_id STRING, table_full_name STRING, collection_id STRING,
                    total_rows BIGINT, valid_rows BIGINT, error_rows BIGINT,
                    warning_rows BIGINT, trust_score DOUBLE, rules_evaluated INT,
                    rules_passed INT, rules_failed INT, checked_at TIMESTAMP
                ) USING DELTA
            """,
            "alerts": f"""
                CREATE TABLE IF NOT EXISTS {prefix}.alerts (
                    alert_id STRING, table_full_name STRING, alert_type STRING,
                    severity STRING, message STRING, created_at TIMESTAMP,
                    acknowledged BOOLEAN, assigned_to STRING
                ) USING DELTA
            """,
        }

        for name, ddl in table_ddls.items():
            try:
                _run(ddl)
                tables_created.append(f"{prefix}.{name}")
            except Exception as e:
                raise HTTPException(
                    status_code=400,
                    detail=f"Failed to create table '{prefix}.{name}': {e}",
                )

    save_runtime_config({
        "warehouse_id": request.warehouse_id,
        "dq_catalog": request.dq_catalog or "",
        "dq_schema": request.dq_schema or "",
        "initialized": True,
    })

    message = (
        "Setup complete. All metadata tables created successfully."
        if use_uc
        else "Setup complete. SQL Warehouse configured (no Unity Catalog metadata)."
    )
    return InitializeResponse(
        success=True,
        catalog_created=request.dq_catalog or "",
        schema_created=prefix,
        tables_created=tables_created,
        message=message,
    )
