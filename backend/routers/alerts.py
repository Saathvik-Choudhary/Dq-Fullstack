from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from backend.services import dqx_dashboard

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


class AssignRequest(BaseModel):
    assigned_to: str


@router.get("")
def list_alerts(acknowledged: Optional[bool] = None):
    try:
        return dqx_dashboard.get_alerts(acknowledged)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str):
    try:
        dqx_dashboard.acknowledge_alert(alert_id)
        return {"status": "acknowledged", "alert_id": alert_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{alert_id}/assign")
def assign_alert(alert_id: str, request: AssignRequest):
    try:
        dqx_dashboard.assign_alert(alert_id, request.assigned_to)
        return {"status": "assigned", "alert_id": alert_id, "assigned_to": request.assigned_to}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
