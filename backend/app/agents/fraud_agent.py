from __future__ import annotations

import logging
from typing import Literal
from datetime import datetime, timezone, timedelta

from ..services.transaction_store import transaction_store

logger = logging.getLogger(__name__)

FraudRisk = Literal["low", "medium", "high"]

class FraudAgent:
    """
    Analyzes transactions for fraud risk based on:
    - Amount threshold
    - Repeated transactions from the same user (simulated)
    - Suspicious corridors
    """

    # Thresholds for amount risk
    HIGH_RISK_THRESHOLD = 10000.0
    MEDIUM_RISK_THRESHOLD = 5000.0

    # Suspicious country list (mock for demonstration)
    SUSPICIOUS_COUNTRIES = {"Iran", "North Korea", "Syria", "Crimea"}

    def analyze_risk(
        self,
        sender_country: str,
        receiver_country: str,
        amount: float,
    ) -> dict[str, str]:
        """
        Evaluate the fraud risk for a given transaction.
        
        Returns:
            { "fraud_risk": "low" | "medium" | "high" }
        """
        risk_score = 0  # 0: low, 1: medium, 2+: high

        # 1. Amount threshold check
        if amount >= self.HIGH_RISK_THRESHOLD:
            risk_score += 2
        elif amount >= self.MEDIUM_RISK_THRESHOLD:
            risk_score += 1

        # 2. Suspicious corridors check
        if sender_country in self.SUSPICIOUS_COUNTRIES or receiver_country in self.SUSPICIOUS_COUNTRIES:
            risk_score += 2
        
        # 3. Repeated transactions check
        # Look for recent transactions with same corridor in last 5 minutes
        recent_txns = transaction_store.get_all()
        now = datetime.now(timezone.utc)
        
        repeated_count = 0
        for tx in recent_txns:
            tx_time_str = tx.get("timestamp")
            if not tx_time_str:
                continue
            
            try:
                tx_time = datetime.fromisoformat(tx_time_str)
                # If within 5 minutes and same corridor/amount
                if (now - tx_time) < timedelta(minutes=5):
                    if (tx.get("sender_country") == sender_country and 
                        tx.get("receiver_country") == receiver_country and
                        abs(float(tx.get("amount", 0)) - amount) < 0.01):
                        repeated_count += 1
            except (ValueError, TypeError):
                continue

        if repeated_count >= 2:
            risk_score += 2
        elif repeated_count >= 1:
            risk_score += 1

        # Determine final risk level
        fraud_risk: FraudRisk = "low"
        if risk_score >= 2:
            fraud_risk = "high"
        elif risk_score >= 1:
            fraud_risk = "medium"

        logger.info(f"Fraud analysis for {sender_country}->{receiver_country} {amount}: {fraud_risk} (Score: {risk_score})")
        
        return {
            "fraud_risk": fraud_risk
        }
