from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    context: dict | None = None
    session_id: str | None = None


class ChatResponse(BaseModel):
    reply: str
    intent: str
    confidence: float
    suggestions: list[str] = []
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    session_id: str | None = None


class ChatHistoryRequest(BaseModel):
    session_id: str
    limit: int = Field(default=20, ge=1, le=100)


class ChatHistoryResponse(BaseModel):
    session_id: str
    messages: list[ChatMessage]
    total: int
