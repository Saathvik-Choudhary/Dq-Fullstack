from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from backend.services import scheduler as scheduler_service

router = APIRouter(prefix="/api/schedules", tags=["schedules"])


class CreateScheduleRequest(BaseModel):
    name: str
    tables: list[str]
    cron: str
    enabled: bool = True


class UpdateScheduleRequest(BaseModel):
    name: Optional[str] = None
    tables: Optional[list[str]] = None
    cron: Optional[str] = None
    enabled: Optional[bool] = None


@router.get("")
def list_schedules():
    return scheduler_service.get_schedules()


@router.get("/{schedule_id}")
def get_schedule(schedule_id: str):
    s = scheduler_service.get_schedule(schedule_id)
    if not s:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return s


@router.post("")
def create_schedule(request: CreateScheduleRequest):
    if not request.tables:
        raise HTTPException(status_code=400, detail="At least one table is required")
    try:
        return scheduler_service.create_schedule(
            name=request.name,
            tables=request.tables,
            cron=request.cron,
            enabled=request.enabled,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid cron expression: {e}")


@router.put("/{schedule_id}")
def update_schedule(schedule_id: str, request: UpdateScheduleRequest):
    updates = {k: v for k, v in request.model_dump().items() if v is not None}
    result = scheduler_service.update_schedule(schedule_id, updates)
    if not result:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return result


@router.delete("/{schedule_id}")
def delete_schedule(schedule_id: str):
    if not scheduler_service.delete_schedule(schedule_id):
        raise HTTPException(status_code=404, detail="Schedule not found")
    return {"success": True}


@router.post("/{schedule_id}/toggle")
def toggle_schedule(schedule_id: str):
    result = scheduler_service.toggle_schedule(schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return result


@router.post("/{schedule_id}/run-now")
def run_schedule_now(schedule_id: str):
    result = scheduler_service.run_schedule_now(schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return result
