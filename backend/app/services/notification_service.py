from __future__ import annotations

import logging
from typing import Any

import httpx

from app.config import (
    ENABLE_LIVE_INTEGRATIONS,
    HTTP_TIMEOUT_SECONDS,
    SMS_API_KEY,
)

logger = logging.getLogger(__name__)


class NotificationService:
    """
    Sends SMS notifications when a transfer is completed.
    Uses the SMS_API_KEY from .env to authenticate with an SMS gateway.
    Falls back to logging when live integrations are disabled or the API call fails.

    Example SMS body:
        "You received ₹16450 from Mohan Raj via RemitAI."
    """

    # Placeholder SMS provider URL (swap for Twilio / MSG91 / Fast2SMS etc.)
    _SMS_API_URL = "https://www.fast2sms.com/dev/bulkV2"

    # ------------------------------------------------------------------ #
    #  Message formatting
    # ------------------------------------------------------------------ #

    @staticmethod
    def _build_sms_body(
        receiver_amount: float,
        sender_name: str = "RemitAI User",
        currency_symbol: str = "₹",
    ) -> str:
        """Build the notification message string."""
        formatted_amount = f"{currency_symbol}{receiver_amount:,.2f}"
        return f"You received {formatted_amount} from {sender_name} via RemitAI."

    # ------------------------------------------------------------------ #
    #  Live SMS dispatch
    # ------------------------------------------------------------------ #

    async def _send_sms_live(
        self,
        phone_number: str,
        message: str,
    ) -> dict[str, Any]:
        """Send an SMS via the configured SMS provider."""
        headers = {
            "authorization": SMS_API_KEY,
            "Content-Type": "application/json",
        }
        payload = {
            "route": "q",  # quick / transactional
            "message": message,
            "numbers": phone_number,
        }

        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
            resp = await client.post(self._SMS_API_URL, json=payload, headers=headers)
            resp.raise_for_status()
            return resp.json()

    # ------------------------------------------------------------------ #
    #  Public API
    # ------------------------------------------------------------------ #

    async def send_transfer_notification(
        self,
        receiver_amount: float,
        receiver_country: str,
        sender_name: str = "RemitAI User",
        receiver_phone: str | None = None,
        currency_symbol: str = "₹",
    ) -> dict[str, Any]:
        """
        Send a notification after a successful transfer.

        Returns a dict with the notification status and message body.
        """
        message = self._build_sms_body(
            receiver_amount=receiver_amount,
            sender_name=sender_name,
            currency_symbol=currency_symbol,
        )

        result: dict[str, Any] = {
            "notification_sent": False,
            "message": message,
            "channel": "sms",
        }

        # Attempt live delivery if integrations are enabled and a phone number is given
        if ENABLE_LIVE_INTEGRATIONS and SMS_API_KEY and receiver_phone:
            try:
                api_resp = await self._send_sms_live(
                    phone_number=receiver_phone,
                    message=message,
                )
                result["notification_sent"] = True
                result["provider_response"] = api_resp
                logger.info("SMS sent to %s: %s", receiver_phone, message)
                return result
            except Exception as exc:
                logger.warning("SMS delivery failed, logging instead: %s", exc)

        # Fallback: log the notification (always succeeds)
        logger.info(
            "[NotificationService] SMS (simulated) -> %s | country=%s",
            message,
            receiver_country,
        )
        result["notification_sent"] = True
        result["delivery_mode"] = "simulated"
        return result
