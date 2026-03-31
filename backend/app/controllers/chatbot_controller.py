from __future__ import annotations

import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.chatbot_service import chatbot_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["chatbot"])

# ──────────────────── Request Models ──────────────────── #

class TrainRequest(BaseModel):
    question: str = Field(..., min_length=5)
    answer: str = Field(..., min_length=10)

class QueryRequest(BaseModel):
    user_id: str = "guest"
    message: str = Field(..., min_length=1)

class HistoryResponse(BaseModel):
    user_id: str
    message: str
    response: str
    timestamp: str

# ──────────────────── Endpoints ──────────────────── #

@router.post("/chatbot")
async def query_chatbot(req: QueryRequest):
    """
    FEATURE 3 — CHATBOT QUERY API
    Processes user queries using embeddings + FAISS + LLM.
    """
    result = chatbot_service.query(req.message, req.user_id)
    
    # Feature 4 — FALLBACK RESPONSE
    if result.get("needs_escalation", False):
        return {
            "response": "I couldn't find the exact answer. Please contact customer support.",
            "confidence": result.get("confidence", 0),
            "escalated": True
        }
        
    return {"response": result["response"]}

@router.post("/train")
@router.post("/train-chatbot") # Alias for SPEC
async def train_chatbot_spec(req: TrainRequest):
    """
    FEATURE 6 — ADMIN TRAINING API
    """
    try:
        result = chatbot_service.train(req.question, req.answer)
        return {"message": "Knowledge base updated", "count": result["count"]}
    except Exception as e:
        logger.error("Chatbot train error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history")
async def get_chat_history(user_id: Optional[str] = None):
    """
    Retrieve conversation logs (Feature 4).
    """
    history = chatbot_service.get_history(user_id)
    return history

@router.get("/kb")
async def get_knowledge_base():
    """
    Retrieve current KB for the Admin Panel.
    """
    return chatbot_service.kb
