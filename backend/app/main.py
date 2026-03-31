# Triggering reload...
import time
import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.controllers.transfer_controller import router as transfer_router
from app.controllers.transaction_controller import router as transaction_router
from app.controllers.auth_controller import router as auth_router
from app.controllers.payment_controller import router as payment_router
from app.controllers.country_controller import router as country_router
from app.controllers.admin_controller import router as admin_router
from app.controllers.chatbot_controller import router as chatbot_router

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("remitai")

app = FastAPI(title="AI Remittance Optimization API", version="1.0.0")

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    logger.info(f"{request.method} {request.url.path} - {process_time:.4f}s")
    return response

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"error": "Internal Server Error", "detail": str(exc)},
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(transfer_router)
app.include_router(transaction_router)
app.include_router(auth_router)
app.include_router(payment_router)
app.include_router(country_router)
app.include_router(admin_router)
app.include_router(chatbot_router)


# Legacy checkout endpoint removed. All payments are now handled via the /payment router.



@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}

