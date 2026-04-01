from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from backend.models.schemas import ProfileRunRequest
from backend.services import dqx_profiling

router = APIRouter(prefix="/api/profiling", tags=["profiling"])


class BatchRunRequest(BaseModel):
    tables: list[str]
    sample_fraction: float = 0.3
    limit: int = 1000


@router.post("/run")
def run_profile(request: ProfileRunRequest):
    try:
        return dqx_profiling.profile_table(
            request.table_full_name,
            request.sample_fraction,
            request.limit,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch-run")
def batch_run_profile(request: BatchRunRequest):
    if not request.tables:
        raise HTTPException(status_code=400, detail="At least one table is required")
    results = []
    for table in request.tables:
        try:
            result = dqx_profiling.profile_table(table, request.sample_fraction, request.limit)
            results.append({"table": table, "status": "completed", "run_id": result.get("run_id")})
        except Exception as e:
            results.append({"table": table, "status": "failed", "error": str(e)})
    return {"results": results, "total": len(results)}


@router.get("/runs")
def list_profile_runs(time_filter: str = "30d"):
    try:
        return dqx_profiling.get_profile_runs(time_filter)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/runs/{run_id}")
def get_profile_run(run_id: str):
    try:
        detail = dqx_profiling.get_profile_run_detail(run_id)
        if not detail:
            raise HTTPException(status_code=404, detail="Profile run not found")
        return detail
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/runs/{run_id}/rerun")
def rerun_profile(run_id: str):
    try:
        detail = dqx_profiling.get_profile_run_detail(run_id)
        if not detail:
            raise HTTPException(status_code=404, detail="Profile run not found")
        return dqx_profiling.profile_table(detail["table_full_name"])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
