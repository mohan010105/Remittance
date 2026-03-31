import httpx
from typing import Optional, Dict, Any
from app.config import SUPABASE_URL, SUPABASE_ANON_KEY

class SupabaseAuth:
    def __init__(self):
        self.base_url = SUPABASE_URL.rstrip('/')
        self.api_key = SUPABASE_ANON_KEY
        self.headers = {
            "apikey": self.api_key,
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

    async def signup(self, email: str, password: str, role: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{self.base_url}/auth/v1/signup",
                json={"email": email, "password": password, "data": {"role": role}},
                headers=self.headers
            )
            if resp.status_code >= 400:
                return {"error": resp.json()}
            return resp.json()

    async def login(self, email: str, password: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{self.base_url}/auth/v1/token?grant_type=password",
                json={"email": email, "password": password},
                headers=self.headers
            )
            if resp.status_code >= 400:
                return {"error": resp.json()}
            return resp.json()

    async def reset_password(self, email: str) -> Dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{self.base_url}/auth/v1/recover",
                json={"email": email},
                headers=self.headers
            )
            if resp.status_code >= 400:
                return {"error": resp.json()}
            return {"message": "Recovery email sent"}
