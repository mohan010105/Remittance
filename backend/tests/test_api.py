import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_get_countries():
    response = client.get("/countries")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_transfer_optimization():
    payload = {
        "sender_country": "India",
        "receiver_country": "United States",
        "amount": 1000,
        "receiver_currency": "USD",
        "transfer_speed": "economy",
        "payout_method": "bank deposit",
        "payment_method": "UPI"
    }
    response = client.post("/transfer", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "best_route" in data
    assert "routes" in data
    assert len(data["routes"]) > 0

def test_get_transactions():
    response = client.get("/transactions")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_analytics():
    response = client.get("/analytics")
    assert response.status_code == 200
    data = response.json()
    assert "total_transactions" in data
