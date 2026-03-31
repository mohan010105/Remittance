from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Request

from app.models.transfer_model import TransferRequest, TransferResponse
from app.services.optimization_service import OptimizationService


router = APIRouter()
_optimization_service = OptimizationService()


def _extract_client_ip(request: Request) -> Optional[str]:
    xff = request.headers.get("x-forwarded-for")
    if xff:
        # XFF can be a comma-separated list; first is usually the client.
        return xff.split(",")[0].strip()
    if request.client:
        return request.client.host
    return None


@router.post("/routes", response_model=TransferResponse)
async def transfer(request_body: TransferRequest, request: Request) -> TransferResponse:
    client_ip = _extract_client_ip(request)
    try:
        result = await _optimization_service.optimize_transfer(request_body, client_ip=client_ip)
        return TransferResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transfer optimization failed: {e}") from e


@router.get("/decision-flow")
async def decision_flow() -> dict:
    """Return the step-by-step logic used in the most recent optimization."""
    flow = _optimization_service.latest_flow
    if not flow:
        # Static representative flow for demo if nothing has run yet
        flow = [
            "Corridor Agent analyzed routes",
            "FX Agent fetched exchange rate",
            "Route Agent selected best path",
            "Last Mile Agent selected payout"
        ]
    return {"flow": flow}

