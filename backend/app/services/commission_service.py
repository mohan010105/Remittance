from __future__ import annotations

def calculate_commission(amount: float, speed: str, payout_method: str) -> dict:
    speed_rate = 0.01
    if speed.lower() == "instant":
        speed_rate = 0.03
    elif speed.lower() == "fast":
        speed_rate = 0.02
        
    payout_rate = 0.0
    pm = payout_method.lower()
    if pm == "post office pickup":
        payout_rate = 0.015
    elif pm == "bank deposit":
        payout_rate = 0.01
    elif pm == "mobile wallet":
        payout_rate = 0.005
    elif pm == "cash agent":
        payout_rate = 0.02
        
    total_percent = speed_rate + payout_rate
    commission_fee = float(f"{amount * total_percent:.2f}")
    
    return {
        "commission_fee": commission_fee,
        "commission_rate": total_percent
    }
