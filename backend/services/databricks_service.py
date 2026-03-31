from functools import lru_cache
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.catalog import (
    CatalogInfo,
    SchemaInfo,
    TableInfo,
    ColumnInfo,
)
from backend.config import get_settings


@lru_cache()
def get_workspace_client() -> WorkspaceClient:
    """Returns a WorkspaceClient using auto-detected credentials.

    In Databricks Apps the service principal env vars are injected automatically.
    For local dev, reads DATABRICKS_HOST / DATABRICKS_TOKEN from environment.
    """
    settings = get_settings()
    if settings.databricks_token:
        return WorkspaceClient(
            host=settings.databricks_host,
            token=settings.databricks_token,
        )
    return WorkspaceClient()


def list_catalogs() -> list[dict]:
    w = get_workspace_client()
    catalogs = []
    for c in w.catalogs.list():
        catalogs.append({
            "name": c.name,
            "comment": c.comment,
            "owner": c.owner,
        })
    return catalogs


def list_schemas(catalog_name: str) -> list[dict]:
    w = get_workspace_client()
    schemas = []
    for s in w.schemas.list(catalog_name=catalog_name):
        schemas.append({
            "name": s.name,
            "catalog_name": catalog_name,
            "comment": s.comment,
            "owner": s.owner,
        })
    return schemas


def list_tables(catalog_name: str, schema_name: str) -> list[dict]:
    w = get_workspace_client()
    tables = []
    for t in w.tables.list(catalog_name=catalog_name, schema_name=schema_name):
        tables.append({
            "name": t.name,
            "catalog_name": catalog_name,
            "schema_name": schema_name,
            "table_type": t.table_type.value if t.table_type else None,
            "data_source_format": (
                t.data_source_format.value if t.data_source_format else None
            ),
            "comment": t.comment,
            "owner": t.owner,
            "storage_location": t.storage_location,
            "created_at": str(t.created_at) if t.created_at else None,
            "updated_at": str(t.updated_at) if t.updated_at else None,
        })
    return tables


def get_table_details(catalog: str, schema: str, table: str) -> dict:
    w = get_workspace_client()
    full_name = f"{catalog}.{schema}.{table}"
    t = w.tables.get(full_name)
    columns = []
    if t.columns:
        for col in t.columns:
            columns.append({
                "name": col.name,
                "type_name": col.type_name.value if col.type_name else "",
                "type_text": col.type_text or "",
                "position": col.position or 0,
                "nullable": col.nullable if col.nullable is not None else True,
                "comment": col.comment,
            })
    return {
        "name": t.name,
        "catalog_name": catalog,
        "schema_name": schema,
        "table_type": t.table_type.value if t.table_type else None,
        "data_source_format": (
            t.data_source_format.value if t.data_source_format else None
        ),
        "columns": columns,
        "comment": t.comment,
        "owner": t.owner,
        "storage_location": t.storage_location,
        "created_at": str(t.created_at) if t.created_at else None,
        "updated_at": str(t.updated_at) if t.updated_at else None,
    }


def execute_sql(query: str) -> list[dict]:
    """Execute a SQL query via the SQL warehouse and return rows as dicts."""
    w = get_workspace_client()
    settings = get_settings()
    result = w.statement_execution.execute_statement(
        warehouse_id=settings.warehouse_id,
        statement=query,
        wait_timeout="30s",
    )
    if not result.result or not result.result.data_array:
        return []
    columns = [col.name for col in result.manifest.schema.columns]
    rows = []
    for row_data in result.result.data_array:
        rows.append(dict(zip(columns, row_data)))
    return rows
