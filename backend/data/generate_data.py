import json
import random
import uuid
from datetime import datetime, timedelta, timezone

# ──────────────────── Configuration ──────────────────── #

COUNTRIES = ["USA", "UAE", "UK", "Singapore", "Canada", "Australia", "Germany", "Saudi Arabia", "Qatar", "India", "Philippines", "Bangladesh", "Pakistan", "Nigeria"]
CURRENCIES = {
    "USA": "USD", "UAE": "AED", "UK": "GBP", "Singapore": "SGD", "Canada": "CAD", 
    "Australia": "AUD", "Germany": "EUR", "Saudi Arabia": "SAR", "Qatar": "QAR", 
    "India": "INR", "Philippines": "PHP", "Bangladesh": "BDT", "Pakistan": "PKR", "Nigeria": "NGN"
}
BASE_RATES = {
    "USD": 1.0, "EUR": 0.92, "GBP": 0.79, "AED": 3.67, "SGD": 1.34, 
    "INR": 83.3, "PHP": 56.1, "BDT": 109.8, "PKR": 278.5, "NGN": 1450.0
}

# ──────────────────── 1. Corridors ──────────────────── #

def generate_corridors(count=100):
    corridors = []
    pairs = []
    while len(corridors) < count:
        s = random.choice(COUNTRIES)
        r = random.choice(COUNTRIES)
        if s == r or (s, r) in pairs: continue
        
        pairs.append((s, r))
        routes = []
        route_types = ["SWIFT", "Blockchain", "MobileMoney", "BankTransfer"]
        for rt in random.sample(route_types, k=random.randint(2, 4)):
            if rt == "Blockchain":
                fee, time, rel = random.uniform(2, 8), random.uniform(0.1, 1), random.uniform(0.8, 0.95)
            elif rt == "SWIFT":
                fee, time, rel = random.uniform(15, 35), random.uniform(24, 72), random.uniform(0.95, 0.99)
            elif rt == "MobileMoney":
                fee, time, rel = random.uniform(5, 12), random.uniform(0.5, 4), random.uniform(0.85, 0.92)
            else: # BankTransfer
                fee, time, rel = random.uniform(10, 20), random.uniform(4, 24), random.uniform(0.9, 0.97)
            
            routes.append({
                "route_type": rt,
                "transfer_fee": round(fee, 2),
                "transfer_time_hours": round(time, 1),
                "reliability_score": round(rel, 2)
            })
        
        corridors.append({
            "sender_country": s,
            "receiver_country": r,
            "routes": routes
        })
    return corridors

# ──────────────────── 2. FX Rates ──────────────────── #

def generate_fx_rates():
    rates = []
    currencies = list(BASE_RATES.keys())
    for base in currencies:
        for target in currencies:
            if base == target: continue
            # rate = target_val / base_val
            rate = BASE_RATES[target] / BASE_RATES[base]
            # Add some noise
            rate *= random.uniform(0.98, 1.02)
            
            rates.append({
                "base_currency": base,
                "target_currency": target,
                "exchange_rate": round(rate, 4),
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
    return rates

# ──────────────────── 3. Chatbot FAQ ──────────────────── #

def generate_faq(count=200):
    templates = [
        ("How long does a transfer take to {country}?", "Transfers to {country} usually take between {time_min} and {time_max} hours depending on the route choice."),
        ("What are the fees for sending money to {country}?", "Fees for {country} vary. Blockchain is cheapest (avg ${fee_low}), while SWIFT can be around ${fee_high}."),
        ("Is my money safe when sending to {country}?", "Yes, all transfers to {country} are encrypted and follow international financial compliance standards."),
        ("Can I use {payout} in {country}?", "Yes, {payout} is a supported payout method in {country} for all our verified users."),
        ("Why is my transaction to {country} pending?", "Transactions to {country} may be pending due to bank verification or standard AML checks in the receiving corridor."),
        ("What is the exchange rate for {curr}?", "The current mid-market rate for {curr} is approximately {rate} per USD, updated in real-time."),
        ("How do I track my transfer?", "You can track any transfer using your Transaction ID in the 'Activity' tab of your dashboard."),
        ("Can I cancel a transfer after it's been sent?", "Transfers can only be cancelled before they reach 'Processing' status. Usually within the first 10 minutes."),
        ("My payment failed, what should I do?", "Please check your card details or balance. If the amount was debited, it will be refunded within 3-5 business days."),
        ("Do you support {curr} payouts?", "Yes, we support local payouts in {curr} for all supported corridors."),
        ("What is the maximum I can send to {country}?", "Standard accounts can send up to $10,000 per day to {country}. Higher limits require KYC Level 2."),
        ("Are there hidden charges?", "No, RemitAI shows all fees upfront including the speed fee and route cost."),
        ("Is RemitAI available in {country}?", "Currently we support sending FROM {sender_countries} and receiving IN {receiver_countries}."),
    ]
    
    faqs = []
    payouts = ["Bank Deposit", "Cash Pickup", "Mobile Wallet", "UPI"]
    
    for _ in range(count):
        t = random.choice(templates)
        q_fmt = {
            "country": random.choice(COUNTRIES),
            "curr": random.choice(list(BASE_RATES.keys())),
            "payout": random.choice(payouts),
            "time_min": random.randint(1, 4),
            "time_max": random.randint(24, 48),
            "fee_low": random.randint(2, 5),
            "fee_high": random.randint(15, 30),
            "rate": round(random.uniform(0.5, 1500), 2),
            "sender_countries": ", ".join(random.sample(COUNTRIES, 3)),
            "receiver_countries": ", ".join(random.sample(COUNTRIES, 3))
        }
        faqs.append({
            "question": t[0].format(**q_fmt),
            "answer": t[1].format(**q_fmt)
        })
    return faqs

# ──────────────────── 4. Transactions ──────────────────── #

def generate_transactions(count=500):
    txs = []
    routes = ["SWIFT", "Blockchain", "MobileMoney", "BankTransfer"]
    payouts = ["Bank Deposit", "Cash Pickup", "Mobile Wallet", "UPI"]
    statuses = ["completed", "completed", "completed", "pending", "failed", "processing"]
    
    for _ in range(count):
        s_country = random.choice(COUNTRIES)
        r_country = random.choice(COUNTRIES)
        if s_country == r_country: r_country = "India"
        
        txs.append({
            "transaction_id": f"TX-{uuid.uuid4().hex[:8].upper()}",
            "sender_country": s_country,
            "receiver_country": r_country,
            "amount": round(random.uniform(50, 5000), 2),
            "currency": CURRENCIES.get(s_country, "USD"),
            "selected_route": random.choice(routes),
            "transfer_fee": round(random.uniform(2, 45), 2),
            "transfer_time": f"{random.randint(1, 48)}h",
            "payout_method": random.choice(payouts),
            "transaction_status": random.choice(statuses),
            "timestamp": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 30))).isoformat()
        })
    return txs

# ──────────────────── Main Execution ──────────────────── #

if __name__ == "__main__":
    import os
    data_dir = "c:/Users/mailf/OneDrive/Documents/SA_hackathon/backend/data"
    os.makedirs(data_dir, exist_ok=True)
    
    files = {
        "corridors.json": generate_corridors(120),
        "fx_rates.json": generate_fx_rates(),
        "chatbot_faq.json": generate_faq(220),
        "transactions.json": generate_transactions(550)
    }
    
    for filename, data in files.items():
        path = os.path.join(data_dir, filename)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        print(f"Generated {filename} at {path}")
