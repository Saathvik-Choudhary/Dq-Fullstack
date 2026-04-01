"""SQL-based catalog/schema/table discovery via SQL warehouse.

Uses SHOW commands instead of Unity Catalog API, so it works
with only SQL warehouse access (no UC permissions required).
"""

from backend.services.databricks_service import execute_sql


def list_catalogs_sql() -> list[dict]:
    rows = execute_sql("SHOW CATALOGS")
    results = []
    for r in rows:
        name = r.get("catalog", r.get("catalog_name", ""))
        if name:
            results.append({"name": name, "comment": None, "owner": None})
    return results


def list_schemas_sql(catalog: str) -> list[dict]:
    rows = execute_sql(f"SHOW SCHEMAS IN `{catalog}`")
    results = []
    for r in rows:
        name = r.get("databaseName", r.get("schema_name", r.get("namespace", "")))
        if name:
            results.append({"name": name, "catalog_name": catalog, "comment": None, "owner": None})
    return results


def list_tables_sql(catalog: str, schema: str) -> list[dict]:
    rows = execute_sql(f"SHOW TABLES IN `{catalog}`.`{schema}`")
    results = []
    for r in rows:
        name = r.get("tableName", r.get("table_name", ""))
        if name:
            results.append({
                "name": name,
                "catalog_name": catalog,
                "schema_name": schema,
                "table_type": None,
                "data_source_format": None,
                "comment": None,
                "owner": None,
                "storage_location": None,
                "created_at": None,
                "updated_at": None,
            })
    return results


def describe_table_sql(catalog: str, schema: str, table: str) -> dict:
    full_name = f"`{catalog}`.`{schema}`.`{table}`"
    rows = execute_sql(f"DESCRIBE TABLE {full_name}")
    columns = []
    for i, r in enumerate(rows):
        col_name = r.get("col_name", r.get("column_name", ""))
        if not col_name or col_name.startswith("#"):
            break
        columns.append({
            "name": col_name,
            "type_name": r.get("data_type", r.get("type_name", "")),
            "type_text": r.get("data_type", ""),
            "position": i,
            "nullable": True,
            "comment": r.get("comment", None),
        })
    return {
        "name": table,
        "catalog_name": catalog,
        "schema_name": schema,
        "table_type": None,
        "data_source_format": None,
        "columns": columns,
        "comment": None,
        "owner": None,
        "storage_location": None,
        "created_at": None,
        "updated_at": None,
    }
