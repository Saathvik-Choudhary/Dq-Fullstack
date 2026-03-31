from fastapi import APIRouter, HTTPException
from backend.services import dqx_dashboard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def get_summary():
    try:
        return dqx_dashboard.get_dashboard_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/at-risk")
def get_at_risk():
    try:
        return dqx_dashboard.get_at_risk_tables()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/trends")
def get_trends(days: int = 30):
    try:
        return dqx_dashboard.get_quality_trends(days)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
