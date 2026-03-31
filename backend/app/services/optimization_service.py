from __future__ import annotations

import logging
import os
from typing import Any, Optional

from ..agents.corridor_agent import CorridorAgent
from ..agents.fx_agent import FXAgent
from ..agents.last_mile_agent import LastMileAgent
from ..agents.route_agent import RouteOptimizationAgent
from ..agents.fraud_agent import FraudAgent
from ..models.transfer_model import TransferRequest, TransferResponse, TransferRouteType

from .notification_service import NotificationService
from .transaction_store import transaction_store
from .commission_service import calculate_commission

logger = logging.getLogger(__name__)


class OptimizationService:
    """
    Orchestrates the multi-agent pipeline:
    1) Fraud Agent     -> initial risk assessment
    2) Corridor Agent  -> candidate corridors/routes
    3) FX Agent        -> exchange rate (sender -> receiver)
    4) Route Agent     -> choose best route by scoring
    5) Last Mile Agent -> payout method
    6) Payment Service -> Stripe payment intent creation
    7) Notification    -> SMS after successful payment
    """

    def __init__(self) -> None:
        self._corridor_agent = CorridorAgent()
        self._route_agent = RouteOptimizationAgent()
        self._fx_agent = FXAgent()
        self._last_mile_agent = LastMileAgent()

        self._notification_service = NotificationService()
        self._fraud_agent = FraudAgent()
        self.latest_flow: list[str] = []

    async def _simulate_blockchain_submission(self, amount: float) -> dict[str, Any]:
        # Blockchain transfer route simulation.
        tx_hash = f"0x{hash(str(amount)) & 0xFFFFFFFFFFFFFFFF:016x}"
        return {"tx_hash": tx_hash, "status": "submitted"}

    async def _maybe_persist_transfer(self, request: TransferRequest, response: TransferResponse) -> None:
        mongo_url = os.getenv("MONGODB_URL", "").strip()
        if not mongo_url:
            return

        try:
            from pymongo import MongoClient

            db_name = os.getenv("MONGODB_DB", "remittance")
            collection_name = os.getenv("MONGODB_COLLECTION", "transfers")
            client = MongoClient(mongo_url, serverSelectionTimeoutMS=2000)
            db = client[db_name]
            coll = db[collection_name]
            coll.insert_one(
                {
                    "request": request.model_dump(),
                    "response": response.model_dump(),
                    "meta": {"source": "optimization_service"},
                }
            )
        except Exception:
            return

    async def optimize_transfer(self, request_body: TransferRequest, client_ip: Optional[str]) -> dict[str, Any]:
        from app.services.charge_calculator import calculate_fees
        decision_flow: list[str] = []

        # 1. Fraud Agent
        fraud_result = self._fraud_agent.analyze_risk(
            sender_country=request_body.sender_country,
            receiver_country=request_body.receiver_country,
            amount=request_body.amount,
        )
        fraud_risk = fraud_result["fraud_risk"]
        decision_flow.append(f"Fraud Agent assessed risk as {fraud_risk}")

        # 2. Corridor Agent
        sender_currency = getattr(request_body, "sender_currency", "USD")
        receiver_currency = getattr(request_body, "receiver_currency", "USD")

        candidates = self._corridor_agent.find_routes(
            sender_country=request_body.sender_country,
            receiver_country=request_body.receiver_country,
            amount=request_body.amount,
            sender_currency=sender_currency,
            receiver_currency=receiver_currency,
        )
        decision_flow.append(f"Corridor Agent identified {len(candidates)} possible paths")

        # 3. FX Agent
        fx_result = await self._fx_agent.get_exchange_rate(
            sender_country=request_body.sender_country,
            receiver_country=request_body.receiver_country,
            amount=request_body.amount,
        )
        exchange_rate = fx_result["exchange_rate"]
        best_source = fx_result.get("best_source", "Primary API")
        all_sources = fx_result.get("all_sources", {})
        
        if all_sources:
            comparison_str = ", ".join(f"{k}: {v}" for k, v in all_sources.items())
            decision_flow.append(f"FX Agent compared live rates [{comparison_str}] and selected highest payout: {best_source} ({exchange_rate})")
        else:
            decision_flow.append(f"FX Agent fetched exchange rate: {exchange_rate} from {best_source}")

        # 4. Route Calculation
        routes_list = []
        for cand in candidates:
            route_name = cand.route_type
            
            # Use candidate's dynamic time
            transfer_time = f"{cand.transfer_time} minutes" if cand.transfer_time < 60 else f"{cand.transfer_time // 60} hours"

            fees = calculate_fees(
                amount=request_body.amount,
                route_name=route_name,
                transfer_speed=request_body.transfer_speed,
                payout_method=request_body.payout_method,
                payment_method=request_body.payment_method
            )

            # Assign distinct FX sources to matching transmission routes based on market reality
            route_fx = exchange_rate
            if all_sources:
                nm = route_name.upper()
                if "CRYPTO" in nm or "STRIPE" in nm:
                    route_fx = all_sources.get("OANDA", exchange_rate)
                elif "SWIFT" in nm or "BANK" in nm:
                    route_fx = all_sources.get("Local Bank Rate", exchange_rate)
                elif "P2P" in nm:
                    route_fx = all_sources.get("XE Forex", exchange_rate)
                elif "FOREX" in nm or "DIRECT" in nm:
                    route_fx = all_sources.get("ExchangeRate-API", exchange_rate)

            routes_list.append({
                "route_name": route_name,
                "transfer_time": transfer_time,
                "fees": fees,
                "exchange_rate": round(float(route_fx), 6),
                "reliability_score": cand.reliability
            })

        # 5. Determine Best Route using the new RouteOptimizer
        from app.services.route_optimizer import route_optimizer
        best_route_data = route_optimizer.select_best_route(routes_list)
        best_route_name = best_route_data.get("best_route", "Direct Bank Transfer")
        
        decision_flow.append(f"AI Route Optimizer selected path: {best_route_name} (Score: {best_route_data.get('score', 0):.2f})")

        response_data = {
            "best_route": best_route_name,
            "routes": routes_list,
            "fraud_risk": fraud_risk,
            "flow": decision_flow
        }

        self.latest_flow = decision_flow
        return response_data


