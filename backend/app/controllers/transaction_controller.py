from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Query, HTTPException

from app.services.transaction_store import transaction_store

router = APIRouter()


@router.get("/transactions")
async def get_transactions(
    sender_id: Optional[str] = Query(None, description="Filter by sender user ID"),
    receiver_id: Optional[str] = Query(None, description="Filter by receiver user ID"),
    status: Optional[str] = Query(None, description="Filter by transaction status"),
) -> list[dict]:
    """Return transactions with optional filtering by sender_id, receiver_id, and status."""
    records = transaction_store.get_all()

    if sender_id:
        records = [r for r in records if r.get("sender_id") == sender_id]
    if receiver_id:
        records = [r for r in records if r.get("receiver_id") == receiver_id]
    if status:
        records = [r for r in records if r.get("status") == status]

    return records


@router.get("/transaction/{tx_id}")
async def get_transaction(tx_id: int) -> dict:
    """Return past transfer transaction by ID."""
    transactions = transaction_store.get_all()
    for t in transactions:
        if t.get("id") == tx_id:
            return t
    return {"error": "Transaction not found"}


@router.put("/transaction/{tx_id}/status")
async def update_transaction_status(tx_id: int, status: str) -> dict:
    """Update past transfer transaction status."""
    success = transaction_store.update_transaction_status(tx_id, status)
    if success:
        return {"status": "success", "tx_id": tx_id, "new_status": status}
    return {"error": "Transaction not found or status update failed"}


@router.get("/analytics")
async def get_analytics() -> dict:
    """
    Return aggregate statistics for the remittance platform.

    Includes:
        - most_used_corridor
        - average_transfer_fee
        - average_transfer_time
        - route_distribution (SWIFT vs Blockchain vs Mobile Money vs Bank Transfer)
        - total_transactions
        - corridor_counts
    """
@router.get("/corridor-analytics")
async def get_corridor_analytics() -> list[dict]:
    """
    Return detailed corridor analytics sorted by total transactions.
    """
    analytics = transaction_store.compute_analytics()
    counts = analytics.get("corridor_counts", {})
    
    # Transform to list for frontend
    corridors = []
    for corridor, count in counts.items():
        parts = corridor.split(" -> ")
        corridors.append({
            "sender_country": parts[0],
            "receiver_country": parts[1],
            "total_transactions": count,
            # Mock volume and time for demo
            "total_volume": count * 1000,
            "avg_transfer_time": "15 minutes"
        })
    
    # Sort by volume
    corridors.sort(key=lambda x: x["total_volume"], reverse=True)
    return corridors[:5]


@router.get("/transfer-status/{transfer_id}")
async def get_transfer_status(transfer_id: int) -> dict:
    """
    Return real-time transfer status stages:
    1 Payment Received -> 2 Route Selected -> 3 Processing Transfer -> 4 Funds Delivered
    """
    tx = transaction_store.get_by_id(transfer_id)
    if not tx:
        raise HTTPException(status_code=404, detail="Transfer not found")

    # Mapping internal status to tracking stages
    status_map = {
        "payment_initiated": 1,
        "payment_completed": 2,
        "processing": 3,
        "completed": 4
    }
    
    current_status = tx.get("status", "payment_initiated")
    stage_id = status_map.get(current_status, 1)
    
    stages = [
        {"id": 1, "name": "Payment Received", "completed": stage_id >= 1},
        {"id": 2, "name": "Route Selected", "completed": stage_id >= 2},
        {"id": 3, "name": "Processing Transfer", "completed": stage_id >= 3},
        {"id": 4, "name": "Funds Delivered", "completed": stage_id >= 4},
    ]

    return {
        "transfer_id": transfer_id,
        "current_stage": stage_id,
        "status_name": current_status,
        "stages": stages,
        "details": tx
    }
