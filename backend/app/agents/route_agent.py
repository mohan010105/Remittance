from __future__ import annotations

from dataclasses import dataclass
from typing import Final

from ..models.transfer_model import RouteCandidate, TransferRouteType


@dataclass(frozen=True)
class RouteScoreWeights:
    # Weights for scoring algorithm.
    cost: float = 0.42
    speed: float = 0.34
    reliability: float = 0.24


class RouteOptimizationAgent:
    """
    Evaluates each route using transaction fee, transfer time, reliability.
    Selects the optimal route using a scoring algorithm.
    """

    _EPS: Final[float] = 1e-9

    def __init__(self, weights: RouteScoreWeights | None = None) -> None:
        self.weights = weights or RouteScoreWeights()

    @staticmethod
    def _human_time(minutes: int) -> str:
        if minutes < 60:
            return f"{minutes} minutes"
        hours = minutes // 60
        rem = minutes % 60
        if rem == 0:
            return f"{hours} hours"
        return f"{hours}h {rem}m"

    def select_best_route(
        self,
        sender_country: str,
        receiver_country: str,
        amount: float,
        candidates: list[RouteCandidate],
    ) -> dict:
        if not candidates:
            raise ValueError("No route candidates provided")

        scored: list[tuple[float, RouteCandidate, float, int]] = []
        for c in candidates:
            fee = c.fee
            time_min = c.transfer_time
            reliability = c.reliability

            # Formula: score = fee + transfer_time - reliability
            # Find the best (lowest score) route.
            total_score = (
                float(fee)
                + float(time_min)
                - float(reliability)
            )
            scored.append((total_score, c, fee, time_min))

        # We want the lowest score
        scored.sort(key=lambda x: x[0])
        best_score, best_candidate, best_fee, best_time_min = scored[0]

        # Return in a format the controller/service can use directly.
        return {
            "best_route": best_candidate.route_type,
            "transfer_fee": round(float(best_fee), 2),
            "transfer_time": self._human_time(best_time_min),
            "best_score": best_score,
            "selected_reliability": best_candidate.reliability,
        }

