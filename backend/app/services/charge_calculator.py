from __future__ import annotations
from typing import Dict, Any

def calculate_fees(
    amount: float,
    route_name: str,
    transfer_speed: str,
    payout_method: str,
    payment_method: str
) -> Dict[str, Any]:
    """
    total_fee =
    route_fee +
    speed_fee +
    payout_method_fee +
    payment_gateway_fee
    """
    
    # Example logic for fees
    # Route fees (base fees)
    route_fees = {
        "SWIFT": 10.0,
        "Blockchain": 4.0,
        "Mobile Money": 3.0,
        "Bank Transfer": 5.0
    }
    route_fee = route_fees.get(route_name, 5.0)

    # Speed fees
    speed_fees = {
        "instant": 3.0,
        "fast": 2.0,
        "economy": 1.0
    }
    speed_fee = speed_fees.get(transfer_speed.lower(), 1.0)

    # Payout method fees
    payout_fees = {
        "bank deposit": 1.5,
        "post office pickup": 2.0,
        "mobile wallet": 1.0,
        "cash agent": 2.5
    }
    payout_fee = payout_fees.get(payout_method.lower(), 1.5)

    # Payment Gateway fees (based on payment method)
    payment_gateway_fees = {
        "UPI": 0.0,
        "credit card": 2.0,
        "debit card": 1.5,
        "net banking": 1.0,
        "wallet": 0.5
    }
    payment_gateway_fee = payment_gateway_fees.get(payment_method.lower(), 0.5)

    total_fee = route_fee + speed_fee + payout_fee + payment_gateway_fee

    return {
        "route_fee": route_fee,
        "speed_fee": speed_fee,
        "payout_fee": payout_fee,
        "payment_gateway_fee": payment_gateway_fee,
        "total_fee": total_fee
    }
