# AI-Powered Cross-Border Remittance Optimization Backend

## What this backend does

Implements a multi-agent pipeline to recommend the best international remittance route based on:

- transaction fee (cost)
- transfer time (speed)
- reliability

Pipeline:

1. `CorridorAgent` finds available transfer rails (SWIFT, Blockchain, Mobile Money, Bank Transfer) for the country pair.
2. `FXAgent` fetches (or mocks) the exchange rate sender->receiver.
3. `RouteOptimizationAgent` scores each candidate route and selects the best one.
4. `LastMileAgent` decides payout method (bank deposit, mobile wallet, cash agent) using optional geolocation.

## Routes

### `POST /transfer`

Request:

```json
{
  "sender_country": "UAE",
  "receiver_country": "India",
  "amount": 200
}
```

Response:

```json
{
  "best_route": "Blockchain",
  "transfer_fee": 4,
  "transfer_time": "10 minutes",
  "exchange_rate": 82.3,
  "receiver_amount": 16460,
  "payout_method": "Mobile Wallet"
}
```

Extra metadata fields may be included in the response during hackathon/demo runs (payment simulation, currencies, etc.).

## Environment

Edit `backend/.env` if needed.

Important notes:

- Live external integrations are disabled by default for reliable local runs.
- Set `ENABLE_LIVE_INTEGRATIONS=true` to attempt real external calls (FX + geolocation).

## Run locally

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Try:

```bash
curl -X POST "http://127.0.0.1:8000/transfer" ^
  -H "Content-Type: application/json" ^
  -d "{\"sender_country\":\"UAE\",\"receiver_country\":\"India\",\"amount\":200}"
```

## Optional MongoDB persistence

If you want to store transfers:

- Set `MONGODB_URL`
- (optional) `MONGODB_DB` and `MONGODB_COLLECTION`

The API still works if MongoDB is not configured.

