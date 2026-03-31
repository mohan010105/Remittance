from __future__ import annotations
from fastapi import APIRouter
from app.services.country_service import country_service

router = APIRouter()

@router.get("/countries/search")
async def search_countries(q: str = ""):
    return country_service.search_countries(q)

@router.get("/countries")
async def list_countries():
    return country_service.search_countries()
