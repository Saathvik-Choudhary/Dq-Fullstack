from fastapi import APIRouter, HTTPException
from backend.models.schemas import ApplyRulesRequest
from backend.services import dqx_rules

router = APIRouter(prefix="/api/rules", tags=["rules"])


@router.get("/collections")
def list_collections():
    try:
        return dqx_rules.get_rule_collections()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/collections/{collection_id}")
def get_collection(collection_id: str):
    try:
        rules = dqx_rules.get_collection_rules(collection_id)
        if not rules:
            raise HTTPException(status_code=404, detail="Collection not found")
        return {
            "collection_id": collection_id,
            "rules": rules,
            "table_full_name": rules[0].get("table_full_name", "") if rules else "",
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{rule_id}/accept")
def accept_rule(rule_id: str):
    try:
        dqx_rules.update_rule_status(rule_id, "accepted")
        return {"status": "accepted", "rule_id": rule_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{rule_id}/reject")
def reject_rule(rule_id: str):
    try:
        dqx_rules.update_rule_status(rule_id, "rejected")
        return {"status": "rejected", "rule_id": rule_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/collections/{collection_id}/accept-all")
def accept_all(collection_id: str):
    try:
        count = dqx_rules.accept_all_rules(collection_id)
        return {"accepted_count": count, "collection_id": collection_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/apply")
def apply_rules(request: ApplyRulesRequest):
    try:
        return dqx_rules.apply_quality_checks(
            request.collection_id,
            request.table_full_name,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
