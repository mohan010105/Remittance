from __future__ import annotations

from dataclasses import dataclass
from typing import Final

import httpx

from ..config import GEOLOCATION_API_TOKEN, HTTP_TIMEOUT_SECONDS
from ..config import ENABLE_LIVE_INTEGRATIONS
from ..models.transfer_model import PayoutMethod, TransferRouteType


@dataclass(frozen=True)
class GeolocationResult:
    ip_country: str | None


class LastMileAgent:
    """
    Determines the payout method for the receiver:
    - bank deposit
    - mobile wallet
    - cash agent
    """

    _CASH_AGENT_SMALL_AMOUNT: Final[float] = 200.0
    _MOBILE_WALLET_AMOUNT_CEILING: Final[float] = 1000.0

    _MOBILE_WALLET_PREFERRED_RECEIVERS: Final[set[str]] = {
        "India",
        "Philippines",
        "Nigeria",
        "Kenya",
    }

    _BANK_DEPOSIT_AMOUNT_FLOOR: Final[float] = 5000.0

    async def _ipinfo_country(self, client_ip: str) -> GeolocationResult:
        if not ENABLE_LIVE_INTEGRATIONS or not GEOLOCATION_API_TOKEN:
            return GeolocationResult(ip_country=None)

        # ipinfo returns ISO-ish country code in `country`
        # Example: https://ipinfo.io/8.8.8.8/json?token=...
        url = f"https://ipinfo.io/{client_ip}/json?token={GEOLOCATION_API_TOKEN}"
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()
            return GeolocationResult(ip_country=data.get("country"))

    @staticmethod
    def _country_name_from_iso2(iso2: str | None) -> str | None:
        # Minimal mapping for hackathon logic. Expand as needed.
        if not iso2:
            return None
        return {
            "IN": "India",
            "PH": "Philippines",
            "NG": "Nigeria",
            "KE": "Kenya",
            "AE": "UAE",
            "GB": "United Kingdom",
            "US": "United States",
            "MX": "Mexico",
            "CA": "Canada",
        }.get(iso2, None)

    async def determine_payout_details(
        self,
        receiver_country: str,
        payout_method: str,
        client_ip: str | None,
    ) -> dict:
        receiver_country = receiver_country.strip()

        geo_country_name: str | None = None
        if client_ip:
            try:
                geo = await self._ipinfo_country(client_ip)
                geo_country_name = self._country_name_from_iso2(geo.ip_country)
            except Exception:
                geo_country_name = None

        pm = payout_method.lower()
        if pm in ["post office pickup", "cash agent", "bank deposit"]:
            location = "India Post Office" if pm == "post office pickup" else "Local Cash Agent" if pm == "cash agent" else "Local Bank"
            branch = "PO203" if pm == "post office pickup" else "CA105" if pm == "cash agent" else "BK882"
            return {
                "pickup_location": {
                    "name": location,
                    "address": f"Central District, {receiver_country}",
                    "branch_code": branch
                }
            }

        return {}

