from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


TransferRouteType = str
PayoutMethod = Literal["Bank Deposit", "Mobile Wallet", "Cash Agent"]

TransferSpeed = Literal["instant", "fast", "economy"]
PayoutMethodInput = Literal["bank deposit", "post office pickup", "mobile wallet", "cash agent"]

class TransferRequest(BaseModel):
    sender_country: str = Field(..., min_length=2, max_length=64)
    receiver_country: str = Field(..., min_length=2, max_length=64)
    amount: float = Field(..., gt=0)
    sender_currency: str = "USD"
    receiver_currency: str = "INR"
    transfer_speed: TransferSpeed = "economy"
    payout_method: PayoutMethodInput = "bank deposit"
    payment_method: str = "UPI"

    model_config = ConfigDict(extra="forbid")

    @field_validator("sender_country", "receiver_country")
    @classmethod
    def _normalize_countries(cls, v: str) -> str:
        return v.strip()


class RouteInfo(BaseModel):
    route_name: str
    transfer_time: str
    fees: dict[str, float]
    exchange_rate: float
    reliability_score: float

class TransferResponse(BaseModel):
    best_route: str
    routes: list[RouteInfo]
    fraud_risk: str = "low"
    flow: list[str] = Field(default_factory=list)

    # Helpful metadata for debugging/demo purposes; not required by the user spec.
    model_config = ConfigDict(extra="allow")


class RouteCandidate(BaseModel):
    route_type: TransferRouteType
    fee: float = Field(..., ge=0)
    # Estimated transfer time (minutes).
    transfer_time: int = Field(..., ge=0)
    # Reliability score in [0, 1].
    reliability: float = Field(..., ge=0, le=1)

