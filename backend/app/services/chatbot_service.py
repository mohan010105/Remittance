import json
import logging
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, List, Optional

from openai import OpenAI
from app.config import OPENAI_API_KEY

logger = logging.getLogger(__name__)

# Lazy imports for heavy libs
faiss = None
np = None
SentenceTransformer = None

# Paths
_BASE_DIR = Path(__file__).resolve().parents[2]
_DATA_DIR = _BASE_DIR / "data"
_FAQ_FILE = _DATA_DIR / "chatbot_faq.json"
_LOG_FILE = _DATA_DIR / "chat_history.json"
_INDEX_FILE = _DATA_DIR / "chatbot_index.faiss"

class ChatbotService:
    def __init__(self):
        self._lock = threading.Lock()
        self._ensure_files()
        
        # Initialize OpenAI
        self.client = OpenAI(api_key=OPENAI_API_KEY)
        
        # State
        self.kb = self._load_kb()
        self.index = None
        self._embed_model = None
        
        # Start a thread to load the heavy model in background
        threading.Thread(target=self._initialize_heavy_model, daemon=True).start()

    @property
    def embed_model(self):
        return self._embed_model

    def _initialize_heavy_model(self):
        global faiss, np, SentenceTransformer
        try:
            logger.info("Loading heavy AI libraries (FAISS, Transformers)...")
            if faiss is None: import faiss as f; faiss = f
            if np is None: import numpy as n; np = n
            if SentenceTransformer is None: from sentence_transformers import SentenceTransformer as ST; SentenceTransformer = ST
            
            logger.info("Loading model instance...")
            model = SentenceTransformer('all-MiniLM-L6-v2')
            
            # Rebuild index once model is ready
            questions = [item["question"] for item in self.kb]
            embeddings = model.encode(questions)
            dimension = embeddings.shape[1]
            idx = faiss.IndexFlatL2(dimension)
            idx.add(np.array(embeddings).astype('float32'))
            
            with self._lock:
                self._embed_model = model
                self.index = idx
            logger.info("Background AI model loading complete!")
        except Exception as e:
            logger.error("Failed to load embedding model: %s", e)

    def _ensure_files(self):
        _DATA_DIR.mkdir(parents=True, exist_ok=True)
        if not _FAQ_FILE.exists():
            initial_kb = [
                {"question": "How long does a transfer take?", "answer": "Most transfers complete within 5–10 minutes depending on the payment route."},
                {"question": "Why did my payment fail?", "answer": "Payments may fail due to insufficient balance, incorrect card details, or network errors."},
                {"question": "How do I cancel a transfer?", "answer": "Transfers can be cancelled before processing begins. Contact support if you need urgent help."},
                 {"question": "What countries are supported?", "answer": "We support India, USA, UAE, UK, Canada, and many European countries."},
            ]
            _FAQ_FILE.write_text(json.dumps(initial_kb, indent=2), encoding="utf-8")
        if not _LOG_FILE.exists():
            _LOG_FILE.write_text("[]", encoding="utf-8")

    def _load_kb(self) -> List[dict]:
        try:
            return json.loads(_FAQ_FILE.read_text(encoding="utf-8"))
        except:
            return []

    def _save_kb(self):
        _FAQ_FILE.write_text(json.dumps(self.kb, indent=2), encoding="utf-8")

    def _rebuild_index(self):
        if not self.kb:
            return
        
        questions = [item["question"] for item in self.kb]
        embeddings = self.embed_model.encode(questions)
        
        dimension = embeddings.shape[1]
        self.index = faiss.IndexFlatL2(dimension)
        self.index.add(np.array(embeddings).astype('float32'))
        logger.info("FAISS index rebuilt with %d items", len(self.kb))

    def train(self, question: str, answer: str):
        with self._lock:
            self.kb.append({"question": question, "answer": answer})
            self._save_kb()
            self._rebuild_index()
        return {"success": True, "count": len(self.kb)}

    def query(self, message: str, user_id: str = "guest") -> dict:
        message_lower = message.lower()
        
        # ──────────────────── Step 4 — Simple Matching ──────────────────── #
        if "payment fail" in message_lower or "failed" in message_lower:
            response = "Payments may fail due to insufficient balance, incorrect card details, or network issues."
        elif "cancel transfer" in message_lower or "cancel" in message_lower:
            response = "Transfers can be cancelled before processing begins."
        elif "transfer time" in message_lower or "how long" in message_lower:
            response = "Most transfers complete within 5 to 10 minutes depending on the route."
        elif "track" in message_lower or "status" in message_lower:
            response = "You can track your transfer in the transaction history section."
        else:
            # Try to find in our 300+ KB if the specific triggers didn't hit
            found_answer = None
            for item in self.kb:
                if any(word in message_lower for word in item["question"].lower().split()):
                    found_answer = item["answer"]
                    break
            
            if found_answer:
                response = found_answer
            else:
                response = "I'm not sure about that yet. Please contact customer support."

        # Log for History Feature 5
        self._log_chat(user_id, message, response)
        
        return {"response": response}

    def _log_chat(self, user_id: str, message: str, response: str):
        log_entry = {
            "user_id": user_id,
            "message": message,
            "response": response,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        with self._lock:
            logs = json.loads(_LOG_FILE.read_text(encoding="utf-8"))
            logs.append(log_entry)
            _LOG_FILE.write_text(json.dumps(logs, indent=2), encoding="utf-8")

    def get_history(self, user_id: str = None) -> List[dict]:
        try:
            logs = json.loads(_LOG_FILE.read_text(encoding="utf-8"))
            if user_id:
                return [l for l in logs if l["user_id"] == user_id]
            return logs
        except:
            return []

chatbot_service = ChatbotService()
