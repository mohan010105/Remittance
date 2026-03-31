"""
Wallet Service — In-memory wallet simulation for hackathon.
Provides balance checking, deduction, and top-up for user wallets.
"""

from __future__ import annotations

import json
import logging
import threading
from pathlib import Path
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

_WALLET_DB_FILE: Path = Path(__file__).resolve().parents[1] / "data" / "wallets.json"


# Default wallet data for demo
DEFAULT_WALLETS: list[dict[str, Any]] = [
    {"user_id": "default", "wallet_balance": 5000.0, "currency": "INR"},
    {"user_id": "demo_sender", "wallet_balance": 10000.0, "currency": "INR"},
    {"user_id": "user_123", "wallet_balance": 5000.0, "currency": "INR"},
]


class WalletService:
    """
    JSON-file-based wallet storage for hackathon.
    
    Wallet structure:
    {
        "user_id": "123",
        "wallet_balance": 5000,
        "currency": "INR"
    }
    """

    def __init__(self, db_path: Path | None = None) -> None:
        self._db_path = db_path or _WALLET_DB_FILE
        self._lock = threading.Lock()
        self._ensure_file()

    def _ensure_file(self) -> None:
        if not self._db_path.exists():
            self._db_path.parent.mkdir(parents=True, exist_ok=True)
            self._db_path.write_text(
                json.dumps(DEFAULT_WALLETS, indent=2),
                encoding="utf-8",
            )

    def _read_all(self) -> list[dict[str, Any]]:
        try:
            raw = self._db_path.read_text(encoding="utf-8").strip()
            if not raw:
                return []
            return json.loads(raw)
        except (json.JSONDecodeError, FileNotFoundError):
            return []

    def _write_all(self, records: list[dict[str, Any]]) -> None:
        self._db_path.write_text(
            json.dumps(records, indent=2, default=str),
            encoding="utf-8",
        )

    def get_wallet(self, user_id: str) -> Optional[Dict[str, Any]]:
        """Get wallet by user_id. Returns None if not found."""
        with self._lock:
            wallets = self._read_all()
            for w in wallets:
                if w.get("user_id") == user_id:
                    return w
        return None

    def get_or_create_wallet(self, user_id: str, currency: str = "INR", initial_balance: float = 5000.0) -> Dict[str, Any]:
        """Get existing wallet or create a new one with default balance."""
        with self._lock:
            wallets = self._read_all()
            for w in wallets:
                if w.get("user_id") == user_id:
                    return w

            # Create new wallet
            new_wallet = {
                "user_id": user_id,
                "wallet_balance": initial_balance,
                "currency": currency,
            }
            wallets.append(new_wallet)
            self._write_all(wallets)
            logger.info("Created wallet for user %s with balance %s %s", user_id, initial_balance, currency)
            return new_wallet

    def check_balance(self, user_id: str, amount: float) -> Dict[str, Any]:
        """
        Check if wallet has sufficient balance for the transfer.
        
        Returns:
            {
                "sufficient": bool,
                "wallet_balance": float,
                "currency": str,
                "shortfall": float (only if insufficient)
            }
        """
        wallet = self.get_or_create_wallet(user_id)
        balance = wallet["wallet_balance"]
        sufficient = balance >= amount

        result = {
            "sufficient": sufficient,
            "wallet_balance": balance,
            "currency": wallet["currency"],
        }

        if not sufficient:
            result["shortfall"] = round(amount - balance, 2)

        return result

    def deduct_balance(self, user_id: str, amount: float) -> Dict[str, Any]:
        """
        Deduct amount from wallet balance.
        Only succeeds if balance >= amount.
        
        Returns:
            {
                "success": bool,
                "previous_balance": float,
                "new_balance": float,
                "amount_deducted": float,
                "currency": str,
                "error": str (only on failure)
            }
        """
        with self._lock:
            wallets = self._read_all()
            
            for w in wallets:
                if w.get("user_id") == user_id:
                    if w["wallet_balance"] < amount:
                        return {
                            "success": False,
                            "previous_balance": w["wallet_balance"],
                            "new_balance": w["wallet_balance"],
                            "amount_deducted": 0,
                            "currency": w["currency"],
                            "error": f"Insufficient wallet balance. Available: {w['wallet_balance']} {w['currency']}, Required: {amount} {w['currency']}",
                        }

                    prev = w["wallet_balance"]
                    w["wallet_balance"] = round(prev - amount, 2)
                    self._write_all(wallets)
                    
                    logger.info(
                        "Wallet deduction for user %s: %s %s → %s %s",
                        user_id, prev, w["currency"], w["wallet_balance"], w["currency"],
                    )
                    
                    return {
                        "success": True,
                        "previous_balance": prev,
                        "new_balance": w["wallet_balance"],
                        "amount_deducted": amount,
                        "currency": w["currency"],
                    }

            # Wallet not found — create one and try again
            pass

        # Create wallet and retry
        self.get_or_create_wallet(user_id)
        return self.deduct_balance(user_id, amount)

    def topup(self, user_id: str, amount: float) -> Dict[str, Any]:
        """Add funds to wallet."""
        with self._lock:
            wallets = self._read_all()
            for w in wallets:
                if w.get("user_id") == user_id:
                    prev = w["wallet_balance"]
                    w["wallet_balance"] = round(prev + amount, 2)
                    self._write_all(wallets)
                    return {
                        "success": True,
                        "previous_balance": prev,
                        "new_balance": w["wallet_balance"],
                        "currency": w["currency"],
                    }

        wallet = self.get_or_create_wallet(user_id, initial_balance=amount)
        return {
            "success": True,
            "previous_balance": 0,
            "new_balance": wallet["wallet_balance"],
            "currency": wallet["currency"],
        }


# Module-level singleton
wallet_service = WalletService()
