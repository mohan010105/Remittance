from typing import List, Dict, Any

class RouteOptimizer:
    def __init__(self, fee_weight: float = 0.6, time_weight: float = 0.4):
        self.fee_weight = fee_weight
        self.time_weight = time_weight

    def select_best_route(self, candidates: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Calculate score for each route and select the one with the lowest score.
        score = fee_weight * fee + time_weight * transfer_time
        """
        if not candidates:
            return {}

        best_route = None
        min_score = float('inf')

        for candidate in candidates:
            # Normalize or just use raw values as per request
            fee = candidate.get("transfer_fee", 0)
            # Extarct number from "10 minutes"
            time_str = str(candidate.get("transfer_time", "0"))
            time_val = 0
            for token in time_str.split():
                try:
                    time_val = float(token)
                    break
                except ValueError:
                    continue
            
            score = (self.fee_weight * fee) + (self.time_weight * time_val)
            
            if score < min_score:
                min_score = score
                best_route = {
                    "best_route": candidate.get("route_name"),
                    "estimated_time": candidate.get("transfer_time"),
                    "route_fee": candidate.get("transfer_fee"),
                    "score": score
                }

        return best_route

route_optimizer = RouteOptimizer()
