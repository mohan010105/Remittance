from __future__ import annotations

import json
import logging
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

# Persist transactions to a JSON file next to the data/ directory.
_DB_FILE: Path = Path(__file__).resolve().parents[1] / "data" / "transactions.json"


class TransactionStore:
    """
    Lightweight JSON-file-based transaction log for hackathon use.
    Thread-safe via a lock. Each record stores the key transfer fields.

    Stored fields per transaction:
        id, sender_id, sender_name, sender_country,
        receiver_id, receiver_name, receiver_country,
        amount, selected_route, fee, transfer_time,
        exchange_rate, payout_method, payment_method,
        currency, status, timestamp, payment_session_id
    """

    def __init__(self, db_path: Path | None = None) -> None:
        self._db_path = db_path or _DB_FILE
        self._lock = threading.Lock()
        self._ensure_file()

    # ------------------------------------------------------------------ #
    #  Internal helpers
    # ------------------------------------------------------------------ #

    def _ensure_file(self) -> None:
        """Create the JSON file with an empty list if it doesn't exist."""
        if not self._db_path.exists():
            self._db_path.parent.mkdir(parents=True, exist_ok=True)
            self._db_path.write_text("[]", encoding="utf-8")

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

    # ------------------------------------------------------------------ #
    #  Public API
    # ------------------------------------------------------------------ #

    def log_transaction(
        self,
        sender_country: str,
        receiver_country: str,
        amount: float,
        selected_route: str,
        fee: float,
        transfer_time: str,
        exchange_rate: float,
        payout_method: str,
        status: str = "completed",
        sender_id: str | None = None,
        sender_name: str | None = None,
        receiver_id: str | None = None,
        receiver_name: str | None = None,
        payment_method: str | None = None,
        currency: str | None = None,
        payment_session_id: str | None = None,
    ) -> dict[str, Any]:
        """Append a transaction record and return it (with generated id + timestamp)."""
        record: dict[str, Any] = {
            "sender_id": sender_id or "unknown",
            "sender_name": sender_name or "Unknown Sender",
            "sender_country": sender_country,
            "receiver_id": receiver_id or "unknown",
            "receiver_name": receiver_name or "Unknown Receiver",
            "receiver_country": receiver_country,
            "amount": amount,
            "selected_route": selected_route,
            "fee": fee,
            "transfer_time": transfer_time,
            "exchange_rate": exchange_rate,
            "payout_method": payout_method,
            "payment_method": payment_method or "UPI",
            "currency": currency or "INR",
            "status": status,
            "payment_session_id": payment_session_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        with self._lock:
            records = self._read_all()
            record["id"] = len(records) + 1
            records.append(record)
            self._write_all(records)

        logger.info("Transaction #%s logged", record["id"])
        return record

    def update_transaction_status(self, tx_id: int, status: str) -> bool:
        """Update the status of a transaction by ID."""
        with self._lock:
            records = self._read_all()
            for r in records:
                if r.get("id") == tx_id:
                    r["status"] = status
                    self._write_all(records)
                    return True
        return False

    def get_by_id(self, tx_id: int) -> dict[str, Any] | None:
        """Get a transaction by ID."""
        with self._lock:
            records = self._read_all()
            for r in records:
                if r.get("id") == tx_id:
                    return r
        return None

    def get_by_session_id(self, session_id: str) -> dict[str, Any] | None:
        """Get a transaction by Stripe/Payment session ID."""
        with self._lock:
            records = self._read_all()
            for r in records:
                if r.get("payment_session_id") == session_id:
                    return r
        return None

    def get_all(self) -> list[dict[str, Any]]:
        """Return every transaction ever logged."""
        with self._lock:
            return self._read_all()

    # ------------------------------------------------------------------ #
    #  Analytics helpers
    # ------------------------------------------------------------------ #

    def compute_analytics(self) -> dict[str, Any]:
        """
        Aggregate statistics over all stored transactions.

        Returns:
            most_used_corridor   – "SenderCountry -> ReceiverCountry"
            average_transfer_fee – mean fee across all txns
            average_transfer_time – mean numeric time (minutes) if parseable
            route_distribution   – { "SWIFT": n, "Blockchain": n, ... }
            total_transactions   – count
        """
        records = self.get_all()
        total = len(records)

        if total == 0:
            return {
                "total_transactions": 0,
                "most_used_corridor": None,
                "average_transfer_fee": 0,
                "average_transfer_time": "0 minutes",
                "route_distribution": {},
            }

        # --- corridor frequency ---
        corridor_counts: dict[str, int] = {}
        for r in records:
            key = f"{r['sender_country']} -> {r['receiver_country']}"
            corridor_counts[key] = corridor_counts.get(key, 0) + 1
        most_used_corridor = max(corridor_counts, key=corridor_counts.get)  # type: ignore[arg-type]

        # --- average fee ---
        avg_fee = round(sum(r.get("fee", 0) for r in records) / total, 2)

        # --- average transfer time (extract leading number from e.g. "12 minutes") ---
        time_values: list[float] = []
        for r in records:
            raw = str(r.get("transfer_time", "0"))
            # Try to grab the first numeric token
            for token in raw.split():
                try:
                    time_values.append(float(token))
                    break
                except ValueError:
                    continue
        avg_time_min = round(sum(time_values) / len(time_values), 1) if time_values else 0
        avg_time_str = f"{avg_time_min} minutes"

        # --- route distribution ---
        route_dist: dict[str, int] = {}
        for r in records:
            route = r.get("selected_route", "Unknown")
            route_dist[route] = route_dist.get(route, 0) + 1

        return {
            "total_transactions": total,
            "most_used_corridor": most_used_corridor,
            "average_transfer_fee": avg_fee,
            "average_transfer_time": avg_time_str,
            "route_distribution": route_dist,
            "corridor_counts": corridor_counts,
        }


# Module-level singleton so all parts of the app share one instance.
transaction_store = TransactionStore()
