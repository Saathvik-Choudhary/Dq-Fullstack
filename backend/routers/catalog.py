from fastapi import APIRouter, HTTPException
from backend.services import databricks_service

router = APIRouter(prefix="/api", tags=["catalog"])


@router.get("/catalogs")
def list_catalogs():
    try:
        return databricks_service.list_catalogs()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/catalogs/{catalog}/schemas")
def list_schemas(catalog: str):
    try:
        return databricks_service.list_schemas(catalog)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/catalogs/{catalog}/schemas/{schema}/tables")
def list_tables(catalog: str, schema: str):
    try:
        return databricks_service.list_tables(catalog, schema)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tables/{catalog}/{schema}/{table}")
def get_table_details(catalog: str, schema: str, table: str):
    try:
        return databricks_service.get_table_details(catalog, schema, table)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tables/{catalog}/{schema}/{table}/sample")
def get_table_sample(catalog: str, schema: str, table: str, limit: int = 100):
    try:
        full_name = f"{catalog}.{schema}.{table}"
        return databricks_service.execute_sql(
            f"SELECT * FROM {full_name} LIMIT {min(limit, 1000)}"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
