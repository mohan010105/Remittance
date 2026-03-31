import json
import random
import uuid
import os
from datetime import datetime, timedelta, timezone

# ──────────────────── Configuration ──────────────────── #

COUNTRIES = ["USA", "UAE", "UK", "Germany", "Canada", "Australia", "Singapore", "Saudi Arabia", "Qatar", "India", "Philippines", "Bangladesh", "Pakistan", "Nigeria", "Kenya", "Indonesia", "Vietnam", "Mexico"]
CURRENCIES = {
    "USA": "USD", "UAE": "AED", "UK": "GBP", "Germany": "EUR", "Canada": "CAD", 
    "Australia": "AUD", "Singapore": "SGD", "Saudi Arabia": "SAR", "Qatar": "QAR", 
    "India": "INR", "Philippines": "PHP", "Bangladesh": "BDT", "Pakistan": "PKR", 
    "Nigeria": "NGN", "Kenya": "KES", "Indonesia": "IDR", "Vietnam": "VND", "Mexico": "MXN"
}
BASE_RATES = {
    "USD": 1.0, "EUR": 0.92, "GBP": 0.79, "AED": 3.67, "SGD": 1.34, 
    "INR": 83.3, "PHP": 56.1, "BDT": 109.8, "PKR": 278.5, "NGN": 1450.0,
    "KES": 135.0, "IDR": 15700.0, "VND": 24800.0, "MXN": 16.7, "SAR": 3.75, "QAR": 3.64,
    "CAD": 1.35, "AUD": 1.52
}

# ──────────────────── 1. Global Remittance Corridors ──────────────────── #

def generate_corridors(count=150):
    corridors = []
    pairs = set()
    while len(corridors) < count:
        s = random.choice(COUNTRIES)
        r = random.choice(COUNTRIES)
        if s == r or (s, r) in pairs: continue
        
        pairs.add((s, r))
        routes = []
        route_options = ["SWIFT", "Blockchain", "LocalBank", "MobileMoney", "FintechRail"]
        for rt in random.sample(route_options, k=random.randint(2, 4)):
            if rt == "Blockchain":
                fee, time, rel = random.uniform(1, 5), random.uniform(5, 30), random.uniform(0.8, 0.95)
            elif rt == "SWIFT":
                fee, time, rel = random.uniform(15, 45), random.uniform(1440, 4320), random.uniform(0.95, 0.99)
            elif rt == "MobileMoney":
                fee, time, rel = random.uniform(3, 10), random.uniform(1, 60), random.uniform(0.85, 0.93)
            elif rt == "FintechRail":
                fee, time, rel = random.uniform(5, 15), random.uniform(10, 240), random.uniform(0.92, 0.97)
            else: # LocalBank
                fee, time, rel = random.uniform(8, 20), random.uniform(60, 1440), random.uniform(0.9, 0.96)
            
            routes.append({
                "route_type": rt,
                "transfer_fee_usd": round(fee, 2),
                "transfer_time_minutes": int(time),
                "reliability_score": round(rel, 2),
                "liquidity_score": round(random.uniform(0.7, 0.99), 2)
            })
        
        corridors.append({
            "sender_country": s,
            "receiver_country": r,
            "corridor_volume_usd": random.randint(50000000, 95000000000),
            "average_transfer_amount": random.randint(100, 1500),
            "routes": routes
        })
    return corridors

# ──────────────────── 2. FX Market Dataset ──────────────────── #

def generate_fx_rates(count=200):
    rates = []
    currencies = list(BASE_RATES.keys())
    while len(rates) < count:
        base = random.choice(currencies)
        target = random.choice(currencies)
        if base == target: continue
        
        rate = BASE_RATES[target] / BASE_RATES[base]
        rate *= random.uniform(0.97, 1.03)
        
        rates.append({
            "base_currency": base,
            "target_currency": target,
            "exchange_rate": round(rate, 4),
            "volatility_score": round(random.uniform(0.01, 0.1), 3),
            "liquidity_level": random.choice(["High", "Medium", "Low"]),
            "timestamp": (datetime.now(timezone.utc) - timedelta(hours=random.randint(0, 168))).isoformat()
        })
    return rates

# ──────────────────── 3. Remittance Transaction Dataset ──────────────────── #

def generate_transactions(count=1000):
    txs = []
    route_types = ["SWIFT", "Blockchain", "LocalBank", "MobileMoney", "FintechRail"]
    payout_methods = ["Bank", "MobileWallet", "CashPickup"]
    statuses = ["Completed", "Completed", "Completed", "Processing", "Failed"]
    
    for _ in range(count):
        s_country = random.choice(COUNTRIES)
        r_country = random.choice(COUNTRIES)
        if s_country == r_country: r_country = "India"
        
        amount = round(random.uniform(50, 10000), 2)
        base_curr = CURRENCIES.get(s_country, "USD")
        target_curr = CURRENCIES.get(r_country, "USD")
        
        rate = BASE_RATES[target_curr] / BASE_RATES[base_curr]
        rate *= random.uniform(0.99, 1.01)
        
        txs.append({
            "transaction_id": f"TX-{uuid.uuid4().hex[:10].upper()}",
            "sender_country": s_country,
            "receiver_country": r_country,
            "send_currency": base_curr,
            "receive_currency": target_curr,
            "amount_sent": amount,
            "fx_rate_used": round(rate, 4),
            "route_selected": random.choice(route_types),
            "transfer_fee": round(random.uniform(2, 50), 2),
            "payout_method": random.choice(payout_methods),
            "transfer_time_minutes": random.randint(5, 4320),
            "transaction_status": random.choice(statuses),
            "timestamp": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 30))).isoformat()
        })
    return txs

# ──────────────────── 4. Customer Support Chatbot Dataset ──────────────────── #

def generate_chatbot_dataset(count=300):
    intents = ["transfer_status", "fee_inquiry", "speed_inquiry", "fx_rate", "refund_request", "security", "compliance", "payout_options"]
    categories = ["Technical", "Financial", "Legal", "General"]
    
    data = []
    for _ in range(count):
        intent = random.choice(intents)
        cat = "General"
        if intent in ["fee_inquiry", "fx_rate"]: cat = "Financial"
        elif intent in ["security", "compliance"]: cat = "Legal"
        elif intent == "transfer_status": cat = "Technical"
        
        country = random.choice(COUNTRIES)
        curr = random.choice(list(BASE_RATES.keys()))
        
        templates = {
            "transfer_status": ("Where is my transfer to {country}?", "Your transfer TX-{id} to {country} is currently {status}. You can track it in the 'Activity' tab."),
            "fee_inquiry": ("What is the fee for sending money to {country}?", "Fees for {country} start at $2.99 for Blockchain routes and up to $30 for SWIFT. The exact fee depends on speed."),
            "speed_inquiry": ("How fast is Blockchain transfer to {country}?", "Blockchain transfers to {country} are near-instant, typically completing in 10-20 minutes."),
            "fx_rate": ("What is the USD to {curr} rate?", "The current real-time rate for USD to {curr} is {rate}. We update this every 60 seconds."),
            "refund_request": ("I want a refund for my failed transfer.", "Refunds for failed transfers are processed automatically within 3–5 business days to your original payment method."),
            "security": ("Is it safe to send large amounts to {country}?", "Yes, RemitAI uses military-grade encryption and 2FA to ensure your large-value transfers to {country} are 100% secure."),
            "compliance": ("Why do I need to provide my ID for a transfer?", "International regulations require 'Know Your Customer' (KYC) verification for cross-border transfers to prevent fraud and money laundering."),
            "payout_options": ("Can my receiver in {country} collect cash?", "Yes, Cash Pickup is available at over 5,000 partner locations across {country}."),
        }
        
        q_tpl, a_tpl = templates[intent]
        q_fmt = {"country": country, "curr": curr, "id": uuid.uuid4().hex[:6].upper(), "status": "Processing", "rate": round(random.uniform(0.5, 1000), 2)}
        
        data.append({
            "question": q_tpl.format(**q_fmt),
            "answer": a_tpl.format(**q_fmt),
            "intent": intent,
            "category": cat
        })
    return data

# ──────────────────── 5. Fraud & Risk Signals Dataset ──────────────────── #

def generate_fraud_signals(count=200):
    patterns = ["Rapid velocity burst", "IP geolocation mismatch", "Sanction list proximity", "Corridor volume anomaly", "Structuring large amounts", "Multiple destination accounts"]
    signals = []
    for _ in range(count):
        amount = random.uniform(100, 25000)
        risk = random.uniform(0.1, 0.99)
        flagged = risk > 0.75 or amount > 15000
        signals.append({
            "transaction_id": f"TX-{uuid.uuid4().hex[:10].upper()}",
            "sender_country": random.choice(COUNTRIES),
            "receiver_country": random.choice(COUNTRIES),
            "amount": round(amount, 2),
            "risk_score": round(risk, 2),
            "suspicious_pattern": random.choice(patterns) if risk > 0.5 else "Normal",
            "flagged": flagged
        })
    return signals

# ──────────────────── Main Execution ──────────────────── #

if __name__ == "__main__":
    data_dir = "c:/Users/mailf/OneDrive/Documents/SA_hackathon/backend/data"
    os.makedirs(data_dir, exist_ok=True)
    
    files = {
        "corridors.json": generate_corridors(150),
        "fx_rates.json": generate_fx_rates(200),
        "transactions.json": generate_transactions(1000),
        "chatbot_dataset.json": generate_chatbot_dataset(300),
        "fraud_signals.json": generate_fraud_signals(200)
    }
    
    for filename, data in files.items():
        path = os.path.join(data_dir, filename)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        print(f"Generated {filename}")
