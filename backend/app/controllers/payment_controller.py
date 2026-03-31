"""
Payment Controller — Handles all payment method flows:
  1. Credit/Debit Card → Stripe Checkout
  2. UPI → Simulated verification + processing
  3. Wallet → Balance check + deduction
  4. Net Banking → Stripe Checkout redirect

All transfers are gated behind successful payment verification.
"""

from __future__ import annotations

import json
import logging
import re
import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.config import RAZORPAY_KEY_ID
from app.services.razorpay_service import razorpay_service
from app.services.wallet_service import wallet_service
from app.services.transaction_store import transaction_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/payment", tags=["payment"])

# Mock database for user profiles (in production this would be in Supabase/Postgres)
USER_PROFILES = {
    "default": {
        "upi_id": "mohanraj@upi",
        "full_name": "Mohan Raj",
    }
}


# ──────────────────── Request Models ──────────────────── #

class CardPaymentRequest(BaseModel):
    card_number: str = Field(..., min_length=13, max_length=19)
    expiry: str = Field(..., pattern=r"^\d{2}/\d{2}$")
    cvv: str = Field(..., min_length=3, max_length=4)
    cardholder_name: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    currency: str = "INR"
    # Transfer context
    sender_country: str = ""
    receiver_country: str = ""
    route: str = ""
    transfer_speed: str = ""
    payout_method: str = ""
    exchange_rate: float = 0.0


class UPIPaymentRequest(BaseModel):
    upi_id: str = Field(..., min_length=3)
    amount: float = Field(..., gt=0)
    currency: str = "INR"
    # Transfer context
    sender_country: str = ""
    receiver_country: str = ""
    route: str = ""
    transfer_speed: str = ""
    payout_method: str = ""
    exchange_rate: float = 0.0


class WalletPaymentRequest(BaseModel):
    user_id: str = "default"
    amount: float = Field(..., gt=0)
    currency: str = "INR"
    # Transfer context
    sender_country: str = ""
    receiver_country: str = ""
    route: str = ""
    transfer_speed: str = ""
    payout_method: str = ""
    exchange_rate: float = 0.0


class RazorpayOrderRequest(BaseModel):
    amount: float = Field(..., gt=0)
    currency: str = "INR"
    sender_country: str = ""
    receiver_country: str = ""
    route: str = ""
    transfer_speed: str = ""
    payout_method: str = ""
    exchange_rate: float = 0.0

class RazorpayVerifyRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    # Context to log the transaction on verify
    amount: float
    currency: str = "INR"
    sender_country: str
    receiver_country: str
    route: str
    exchange_rate: float
    payout_method: str
    payment_method: str = "card"
    sender_upi: Optional[str] = None
    receiver_upi_dest: Optional[str] = None

class FeeBreakdownResponse(BaseModel):
    transfer_amount: float
    route_fee: float
    speed_fee: float
    payout_fee: float
    payment_method_fee: float
    total_amount: float


# ──────────────────── Validation Helpers ──────────────────── #

def _luhn_check(num: str) -> bool:
    """Validate card number with Luhn algorithm."""
    digits = [int(d) for d in num if d.isdigit()]
    digits.reverse()
    total = 0
    for i, d in enumerate(digits):
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        total += d
    return total % 10 == 0


def _validate_card(card_number: str, expiry: str, cvv: str, cardholder_name: str) -> dict:
    """
    Validate card details. Returns {"valid": True} or {"valid": False, "error": str}.
    """
    clean_num = re.sub(r"\D", "", card_number)

    if len(clean_num) < 13 or len(clean_num) > 16:
        return {"valid": False, "error": "Invalid Card Details: Card number must be 13–16 digits"}

    if not _luhn_check(clean_num):
        return {"valid": False, "error": "Invalid Card Details: Failed checksum validation"}

    # Expiry validation
    try:
        parts = expiry.split("/")
        mm, yy = int(parts[0]), int(parts[1])
        if mm < 1 or mm > 12:
            return {"valid": False, "error": "Invalid Card Details: Invalid expiry month"}
    except (ValueError, IndexError):
        return {"valid": False, "error": "Invalid Card Details: Could not parse expiry date"}

    # CVV validation
    if not re.match(r"^\d{3,4}$", cvv):
        return {"valid": False, "error": "Invalid Card Details: CVV must be 3 or 4 digits"}

    if not cardholder_name.strip():
        return {"valid": False, "error": "Invalid Card Details: Cardholder name is required"}

    return {"valid": True}


def _validate_upi(upi_id: str) -> dict:
    """
    Validate UPI ID. Format: user@provider
    """
    pattern = r"^[a-zA-Z0-9._-]+@[a-zA-Z]{2,}$"
    if not re.match(pattern, upi_id.strip()):
        return {"valid": False, "error": "Invalid UPI ID: Must be in format user@provider (e.g., user@upi)"}
    return {"valid": True}


# ──────────────────── Payment Endpoints ──────────────────── #

@router.post("/validate-card")
async def validate_card(req: CardPaymentRequest):
    """Validate card details before processing."""
    result = _validate_card(req.card_number, req.expiry, req.cvv, req.cardholder_name)
    if not result["valid"]:
        raise HTTPException(status_code=400, detail=result["error"])
    return {"valid": True, "message": "Card details are valid"}


@router.post("/validate-upi")
async def validate_upi(req: UPIPaymentRequest):
    """Validate UPI ID."""
    result = _validate_upi(req.upi_id)
    if not result["valid"]:
        raise HTTPException(status_code=400, detail=result["error"])
    return {"valid": True, "message": "UPI ID is valid"}


@router.post("/create-order")
async def create_razorpay_order(req: RazorpayOrderRequest):
    """
    Create a Razorpay Order.
    Returns order_id for the frontend to open the checkout.
    """
    try:
        order = razorpay_service.create_order(req.amount, req.currency)
        logger.info("Razorpay Order created: %s", order["id"])
        return {
            "success": True,
            "order_id": order["id"],
            "amount": order["amount"],
            "currency": order["currency"],
            "key": RAZORPAY_KEY_ID
        }
    except Exception as e:
        logger.error("Razorpay order error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/verify-payment")
async def verify_razorpay_payment(req: RazorpayVerifyRequest):
    """
    Verify Razorpay signature.
    If valid, execute the transfer (log it).
    """
    is_valid = razorpay_service.verify_signature(
        req.razorpay_order_id, 
        req.razorpay_payment_id, 
        req.razorpay_signature
    )
    
    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid Payment Signature")

    # Payment confirmed -> Execute Transfer
    tx = transaction_store.log_transaction(
        sender_country=req.sender_country,
        receiver_country=req.receiver_country,
        amount=req.amount,
        selected_route=req.route,
        fee=0,
        transfer_time="Processing",
        exchange_rate=req.exchange_rate,
        payout_method=req.payout_method,
        payment_method=req.payment_method,
        status="payment_completed",
        currency=req.currency,
        payment_session_id=req.razorpay_payment_id, # Use payment_id as the session handle
        sender_id=req.sender_upi or "razorpay_user",
        receiver_id=req.receiver_upi_dest or "razorpay_dest"
    )
    
    logger.info("Razorpay confirmed: TX #%s created for order %s", tx["id"], req.razorpay_order_id)
    return {
        "success": True,
        "transaction_id": tx["id"],
        "message": "Payment verified and transfer initiated"
    }


@router.post("/process-upi")
async def process_upi_payment(req: UPIPaymentRequest):
    """
    UPI Payment Flow:
    1. Validate UPI ID
    2. Simulate UPI verification
    3. Simulate payment processing
    4. Log transaction if successful
    """
    # Step 1: Validate
    validation = _validate_upi(req.upi_id)
    if not validation["valid"]:
        raise HTTPException(status_code=400, detail=validation["error"])

    # Step 2+3: Simulated UPI payment (always succeeds for valid IDs in hackathon)
    # In production, this would integrate with a real UPI gateway
    import asyncio
    await asyncio.sleep(0.5)  # Simulate network delay

    # Log the transaction
    tx = transaction_store.log_transaction(
        sender_country=req.sender_country,
        receiver_country=req.receiver_country,
        amount=req.amount,
        selected_route=req.route,
        fee=0,
        transfer_time="Processing",
        exchange_rate=req.exchange_rate,
        payout_method=req.payout_method,
        payment_method="UPI",
        status="payment_completed",
        currency=req.currency,
    )

    logger.info("UPI payment processed for %s, TX #%s", req.upi_id, tx["id"])

    return {
        "success": True,
        "payment_method": "upi",
        "upi_id": req.upi_id,
        "transaction_id": tx["id"],
        "message": "UPI payment successful",
    }


@router.post("/process-wallet")
async def process_wallet_payment(req: WalletPaymentRequest):
    """
    Wallet Payment Flow:
    1. Check wallet balance
    2. If sufficient → deduct and log transaction
    3. If insufficient → return error
    """
    # Step 1: Check balance
    check = wallet_service.check_balance(req.user_id, req.amount)

    if not check["sufficient"]:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient Wallet Balance. Available: ₹{check['wallet_balance']}, Required: ₹{req.amount}. Shortfall: ₹{check.get('shortfall', 0)}",
        )

    # Step 2: Deduct
    deduction = wallet_service.deduct_balance(req.user_id, req.amount)

    if not deduction["success"]:
        raise HTTPException(status_code=400, detail=deduction.get("error", "Wallet deduction failed"))

    # Step 3: Log transaction
    tx = transaction_store.log_transaction(
        sender_country=req.sender_country,
        receiver_country=req.receiver_country,
        amount=req.amount,
        selected_route=req.route,
        fee=0,
        transfer_time="Processing",
        exchange_rate=req.exchange_rate,
        payout_method=req.payout_method,
        payment_method="wallet",
        status="payment_completed",
        currency=req.currency,
    )

    logger.info("Wallet payment: deducted %s from user %s, TX #%s", req.amount, req.user_id, tx["id"])

    return {
        "success": True,
        "payment_method": "wallet",
        "transaction_id": tx["id"],
        "previous_balance": deduction["previous_balance"],
        "new_balance": deduction["new_balance"],
        "amount_deducted": deduction["amount_deducted"],
        "currency": deduction["currency"],
        "message": "Wallet payment successful",
    }


@router.get("/fee-breakdown", response_model=FeeBreakdownResponse)
async def get_fee_breakdown(
    amount: float,
    route: str = "SWIFT",
    speed: str = "economy",
    payout: str = "bank deposit",
    payment_method: str = "card"
):
    """
    Return a detailed, transparent fee structure before payment.
    """
    from app.services.charge_calculator import calculate_fees
    fees = calculate_fees(amount, route, speed, payout, payment_method)
    
    return {
        "transfer_amount": amount,
        "route_fee": fees["route_fee"],
        "speed_fee": fees["speed_fee"],
        "payout_fee": fees["payout_fee"],
        "payment_method_fee": fees["payment_gateway_fee"],
        "total_amount": amount + fees["total_fee"]
    }


@router.get("/wallet-balance")
async def get_wallet_balance(user_id: str = "default"):
    """Fetch user's current wallet balance."""
    wallet = wallet_service.get_or_create_wallet(user_id)
    return {
        "user_id": user_id,
        "wallet_balance": wallet["wallet_balance"],
        "currency": wallet["currency"]
    }


@router.post("/wallet-pay")
async def pay_via_wallet(req: WalletPaymentRequest):
    """
    Internal wallet payment flow.
    Validation: if transfer_amount <= wallet_balance.
    """
    # 1. Check balance
    # Total amount includes fees
    from app.services.charge_calculator import calculate_fees
    fees = calculate_fees(req.amount, req.route, req.transfer_speed, req.payout_method, "wallet")
    total_needed = req.amount + fees["total_fee"]
    
    check = wallet_service.check_balance(req.user_id, total_needed)
    if not check["sufficient"]:
        raise HTTPException(
            status_code=400, 
            detail=f"Insufficient balance. Available: {check['wallet_balance']}, Required: {total_needed}"
        )

    # 2. Deduct
    deduction = wallet_service.deduct_balance(req.user_id, total_needed)
    if not deduction["success"]:
        raise HTTPException(status_code=400, detail=deduction["error"])

    # 3. Log transaction
    tx = transaction_store.log_transaction(
        sender_country=req.sender_country,
        receiver_country=req.receiver_country,
        amount=req.amount,
        selected_route=req.route,
        fee=fees["total_fee"],
        transfer_time="Processing",
        exchange_rate=req.exchange_rate,
        payout_method=req.payout_method,
        payment_method="wallet",
        status="payment_completed",
        currency=req.currency,
        sender_id=req.user_id
    )

    return {
        "success": True,
        "new_balance": deduction["new_balance"],
        "transaction_id": tx["id"],
        "message": "Payment successful via wallet"
    }


# Stripe code removed. Using Razorpay /verify-payment above.


# ──────────────────── Wallet Endpoints ──────────────────── #

@router.get("/wallet/{user_id}")
async def get_wallet(user_id: str):
    """Get wallet balance for a user."""
    wallet = wallet_service.get_or_create_wallet(user_id)
    return wallet


@router.post("/wallet/{user_id}/topup")
async def topup_wallet(user_id: str, amount: float):
    """Add funds to wallet."""
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Top-up amount must be positive")
    result = wallet_service.topup(user_id, amount)
    return result


@router.get("/sender-upi/{user_id}")
async def get_sender_upi(user_id: str):
    """Fetch the sender's registered UPI ID."""
    profile = USER_PROFILES.get(user_id, USER_PROFILES["default"])
    return {"sender_upi": profile["upi_id"]}


class NetBankingLoginRequest(BaseModel):
    bank_name: str
    username: str
    password: str
    amount: float


@router.post("/netbanking/verify")
async def verify_netbanking_login(req: NetBankingLoginRequest):
    """Simulate net banking credential verification and payment."""
    import asyncio
    await asyncio.sleep(1.2)  # Simulate bank handshake
    
    # Mock logic: any password longer than 5 chars is 'valid'
    if len(req.password) < 6:
        return {"success": False, "message": "Invalid bank credentials. Please try again."}
    
    return {
        "success": True, 
        "message": f"Payment of ₹{req.amount} processed successfully via {req.bank_name}",
        "reference_id": str(uuid.uuid4())[:8]
    }
