from fastapi import APIRouter
from typing import Dict, Any

router = APIRouter(prefix="/admin", tags=["admin"])

@router.get("/metrics")
async def get_admin_metrics() -> Dict[str, Any]:
    return {
        "fx_rates": [
            {"pair": "USD/INR", "rate": 83.25, "source": "OANDA", "status": "Active"},
            {"pair": "EUR/INR", "rate": 90.10, "source": "XE", "status": "Active"},
            {"pair": "AED/INR", "rate": 22.65, "source": "Market Base", "status": "Active"},
            {"pair": "GBP/INR", "rate": 105.42, "source": "API Fallback", "status": "Warning"},
        ],
        "corridor_analytics": [
            {"corridor": "UAE \u2192 India", "transactions": 12500, "volume": 3200000, "avg_fee": "2.1%", "avg_speed": "8 min", "reliability": 99.2, "status": "Active", "growth": "+12%"},
            {"corridor": "US \u2192 India", "transactions": 14500, "volume": 6500000, "avg_fee": "1.9%", "avg_speed": "12 mins", "reliability": 98.5, "status": "Active", "growth": "+15%"},
            {"corridor": "US \u2192 Mexico", "transactions": 8900, "volume": 2700000, "avg_fee": "2.5%", "avg_speed": "10 min", "reliability": 97.4, "status": "Active", "growth": "+4%"},
            {"corridor": "UK \u2192 India", "transactions": 8500, "volume": 1200000, "avg_fee": "2.2%", "avg_speed": "45 mins", "reliability": 96.0, "status": "Low Liquidity", "growth": "-2%"}
        ],
        "route_performance": [
            {"route": "Stripe Blockchain (USDC)", "success_rate": 98.5, "avg_latency_text": "10 min", "cost_pct": 1.8},
            {"route": "SWIFT Network", "success_rate": 99.2, "avg_latency_text": "2 days", "cost_pct": 5.4},
            {"route": "Mobile Money / ACH", "success_rate": 97.1, "avg_latency_text": "20 min", "cost_pct": 2.3},
            {"route": "Direct Forex P2P", "success_rate": 94.5, "avg_latency_text": "5 min", "cost_pct": 1.1}
        ],
        "cost_savings": {
            "total_saved_30d": 82450.00,
            "avg_fee_reduction": "62%",
            "avg_transfer_time": "12 min",
            "currency": "USD",
            "breakdown": [
                {"corridor": "UAE \u2192 India", "trad_fee": "$12", "opt_fee": "$4", "savings": "$8"},
                {"corridor": "US \u2192 Philippines", "trad_fee": "$15", "opt_fee": "$6", "savings": "$9"},
                {"corridor": "US \u2192 Mexico", "trad_fee": "$14", "opt_fee": "$5", "savings": "$9"},
                {"corridor": "UK \u2192 India", "trad_fee": "$18", "opt_fee": "$7", "savings": "$11"}
            ]
        },
        "liquidity_pools": [
            {"currency": "USD", "balance": 15200500, "status": "Healthy", "location": "New York (Nostro)"},
            {"currency": "INR", "balance": 845000000, "status": "Low Reserve", "location": "Mumbai (Vostro)"},
            {"currency": "EUR", "balance": 4200000, "status": "Healthy", "location": "Frankfurt (Nostro)"},
            {"currency": "USDC", "balance": 2500000, "status": "Healthy", "location": "Polygon Blockchain"}
        ],
        "fraud_alerts": [
            {"alert_id": "SAR-9281", "user": "John D.", "route": "US->IN", "amount": "$9,500", "risk": "High", "reason": "Rapid succession transfers. Potential velocity abuse.", "status": "Pending Review"},
            {"alert_id": "KYC-1102", "user": "A. Kumar", "route": "AE->IN", "amount": "$12,000", "risk": "Medium", "reason": "Unusual IP geolocation mismatch.", "status": "Pending Review"}
        ]
    }
