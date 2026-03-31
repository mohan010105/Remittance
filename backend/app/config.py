from __future__ import annotations

import os
from pathlib import Path
from typing import Final

from dotenv import load_dotenv


_BACKEND_DIR: Final[Path] = Path(__file__).resolve().parents[1]
_ENV_PATH: Final[Path] = _BACKEND_DIR / ".env"

load_dotenv(dotenv_path=_ENV_PATH)


def _get_env(name: str, default: str | None = None) -> str:
    value = os.getenv(name, default)
    if value is None or value == "":
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


EXCHANGE_RATE_API_KEY: Final[str] = _get_env("EXCHANGE_RATE_API_KEY")
EXCHANGE_RATE_API_SECRET: Final[str] = _get_env("EXCHANGE_RATE_API_SECRET")

SMS_API_KEY: Final[str] = _get_env("SMS_API_KEY", default="").strip()

RAZORPAY_KEY_ID: Final[str] = os.getenv("RAZORPAY_KEY_ID", "rzp_test_SSyOXM62F58cLw")
RAZORPAY_KEY_SECRET: Final[str] = os.getenv("RAZORPAY_KEY_SECRET", "ZQPdVaJiYtLaayHOIjuEMGmU")

OPENAI_API_KEY: Final[str] = os.getenv("OPENAI_API_KEY", "")

BLOCKCHAIN_API_KEY: Final[str] = _get_env("BLOCKCHAIN_API_KEY")

GEOLOCATION_API_TOKEN: Final[str] = _get_env("GEOLOCATION_API_TOKEN")

SUPABASE_URL: Final[str] = _get_env("SUPABASE_URL", default="")
SUPABASE_ANON_KEY: Final[str] = _get_env("SUPABASE_ANON_KEY", default="")

# Default mappings are intentionally small for the hackathon.
COUNTRY_TO_CURRENCY: Final[dict[str, str]] = {
    "UAE": "AED",
    "India": "INR",
    "United States": "USD",
    "USA": "USD",
    "United Kingdom": "GBP",
    "UK": "GBP",
    "Canada": "CAD",
    "European Union": "EUR",
    "Germany": "EUR",
    "France": "EUR",
    "Nigeria": "NGN",
    "Kenya": "KES",
    "Philippines": "PHP",
    "Mexico": "MXN",
}


# If live calls fail (no network, bad keys, etc), we still return deterministic results.
# Set ENABLE_LIVE_INTEGRATIONS=true to try real external calls where implemented.
ENABLE_LIVE_INTEGRATIONS: Final[bool] = os.getenv("ENABLE_LIVE_INTEGRATIONS", "false").lower() == "true"

# Exchange rate provider used by fx_agent.
# You can override via EXCHANGE_RATE_API_BASE_URL.
EXCHANGE_RATE_API_BASE_URL: Final[str] = os.getenv(
    "EXCHANGE_RATE_API_BASE_URL", "https://v6.exchangerate-api.com/v6"
).rstrip("/")

# Timeouts
HTTP_TIMEOUT_SECONDS: Final[float] = float(os.getenv("HTTP_TIMEOUT_SECONDS", "10"))

