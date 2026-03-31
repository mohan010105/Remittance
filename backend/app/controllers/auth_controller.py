from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.auth.supabase_auth import SupabaseAuth

router = APIRouter(prefix="/auth", tags=["auth"])
auth_service = SupabaseAuth()

class AuthRequest(BaseModel):
    email: str
    password: str
    role: Optional[str] = "sender"

class ResetRequest(BaseModel):
    email: str

@router.post("/signup")
async def signup(request: AuthRequest):
    res = await auth_service.signup(request.email, request.password, request.role)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res

@router.post("/login")
async def login(request: AuthRequest):
    res = await auth_service.login(request.email, request.password)
    if "error" in res:
        raise HTTPException(status_code=401, detail=res["error"])
    return res

@router.post("/reset-password")
async def reset_password(request: ResetRequest):
    res = await auth_service.reset_password(request.email)
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res
