from __future__ import annotations

import json
from pathlib import Path
from typing import Final

from ..models.transfer_model import RouteCandidate, TransferRouteType


_DATA_FILE: Final[Path] = Path(__file__).resolve().parents[1] / "data" / "corridors.json"


class CorridorAgent:
    """
    Identifies possible transfer routes between countries (corridors).
    """

    def __init__(self) -> None:
        self._corridors = self._load_corridors()

    def _load_corridors(self) -> dict:
        try:
            return json.loads(_DATA_FILE.read_text(encoding="utf-8"))
        except FileNotFoundError:
            return {}

    def _fallback_candidates(self, sender_country: str, receiver_country: str, amount: float, sender_currency: str, receiver_currency: str) -> list[RouteCandidate]:
        candidates = []
        if sender_currency.upper() == receiver_currency.upper():
            candidates.append(RouteCandidate(route_type=f"Direct Transfer ({sender_currency.upper()})", fee=1.5, transfer_time=120, reliability=0.98))
        else:
            candidates.append(RouteCandidate(route_type=f"Direct Forex ({sender_currency.upper()} to {receiver_currency.upper()})", fee=3.5, transfer_time=1440, reliability=0.92))
            
            # Crypto Bridge path
            candidates.append(RouteCandidate(route_type=f"Crypto Bridge ({sender_currency.upper()} to Crypto to {receiver_currency.upper()})", fee=1.0, transfer_time=15, reliability=0.82))
            
            if sender_currency.upper() != "USD" and receiver_currency.upper() != "USD":
                candidates.append(RouteCandidate(route_type=f"SWIFT Multi-hop ({sender_currency.upper()} to USD to {receiver_currency.upper()})", fee=5.0, transfer_time=2880, reliability=0.90))
            
            candidates.append(RouteCandidate(route_type=f"P2P Network ({sender_currency.upper()} to {receiver_currency.upper()})", fee=2.0, transfer_time=60, reliability=0.88))
            
        return candidates

    def find_routes(self, sender_country: str, receiver_country: str, amount: float, sender_currency: str = "USD", receiver_currency: str = "USD") -> list[RouteCandidate]:
        sender_country = sender_country.strip()
        receiver_country = receiver_country.strip()

        sender_map = self._corridors.get(sender_country)
        if not sender_map:
            return self._fallback_candidates(sender_country, receiver_country, amount, sender_currency, receiver_currency)

        candidates_raw = sender_map.get(receiver_country)
        if not candidates_raw:
            return self._fallback_candidates(sender_country, receiver_country, amount, sender_currency, receiver_currency)

        candidates: list[RouteCandidate] = []
        for item in candidates_raw:
            candidates.append(
                RouteCandidate(
                    route_type=item["route_type"],  # type: ignore[arg-type]
                    fee=float(item.get("fee", item.get("fee_fixed", 0))),
                    transfer_time=int(item.get("transfer_time", item.get("time_min", 0))),
                    reliability=float(item["reliability"]),
                )
            )

        # If JSON provides partial data, fall back to safe defaults (so we show all dynamic bridges).
        if len(candidates) < 4:
            return self._fallback_candidates(sender_country, receiver_country, amount, sender_currency, receiver_currency)

        return candidates

