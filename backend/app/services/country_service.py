from __future__ import annotations
from typing import List, Dict, Optional
from pydantic import BaseModel

class Country(BaseModel):
    country_name: str
    country_code: str
    currency: str

# A simple dataset for the hackathon
COUNTRIES_DATA = [
    {"country_name": "India", "country_code": "IN", "currency": "INR"},
    {"country_name": "United States", "country_code": "US", "currency": "USD"},
    {"country_name": "United Kingdom", "country_code": "GB", "currency": "GBP"},
    {"country_name": "United Arab Emirates", "country_code": "AE", "currency": "AED"},
    {"country_name": "Singapore", "country_code": "SG", "currency": "SGD"},
    {"country_name": "Australia", "country_code": "AU", "currency": "AUD"},
    {"country_name": "Canada", "country_code": "CA", "currency": "CAD"},
    {"country_name": "Germany", "country_code": "DE", "currency": "EUR"},
    {"country_name": "France", "country_code": "FR", "currency": "EUR"},
    {"country_name": "Japan", "country_code": "JP", "currency": "JPY"},
]

class CountryService:
    def search_countries(self, query: str = "") -> List[Dict[str, str]]:
        if not query:
            return COUNTRIES_DATA
        
        query = query.lower()
        results = [
            c for c in COUNTRIES_DATA 
            if query in c["country_name"].lower() or query in c["country_code"].lower()
        ]
        return results

    def get_country_by_code(self, code: str) -> Optional[Dict[str, str]]:
        for c in COUNTRIES_DATA:
            if c["country_code"].upper() == code.upper():
                return c
        return None

country_service = CountryService()
