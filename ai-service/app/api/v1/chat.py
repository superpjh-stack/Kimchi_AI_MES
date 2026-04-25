import logging

from fastapi import APIRouter, Depends

from app.dependencies import get_chat_service, verify_internal_token
from app.schemas.chat import (
    ChatHistoryRequest,
    ChatHistoryResponse,
    ChatMessage,
    ChatRequest,
    ChatResponse,
)
from app.services.chat_service import ChatService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["AI Chat Assistant"])


@router.post(
    "/",
    response_model=ChatResponse,
    summary="Send a message to the MES AI assistant",
    dependencies=[Depends(verify_internal_token)],
)
async def chat(
    payload: ChatRequest,
    service: ChatService = Depends(get_chat_service),
) -> ChatResponse:
    """
    Korean-language MES AI assistant. Answers questions about quality,
    anomaly detection, inventory, production, and shipment.

    If ANTHROPIC_API_KEY is set, uses Claude for natural language responses.
    Otherwise uses a domain-specific rule engine.
    """
    result = await service.chat(
        message=payload.message,
        context=payload.context,
        session_id=payload.session_id,
    )
    return ChatResponse(**result)


@router.post(
    "/history",
    response_model=ChatHistoryResponse,
    summary="Get chat history for a session",
    dependencies=[Depends(verify_internal_token)],
)
async def get_history(
    payload: ChatHistoryRequest,
    service: ChatService = Depends(get_chat_service),
) -> ChatHistoryResponse:
    messages_raw = await service.get_history(payload.session_id, limit=payload.limit)
    messages = [ChatMessage(role=m["role"], content=m["content"]) for m in messages_raw]
    return ChatHistoryResponse(
        session_id=payload.session_id,
        messages=messages,
        total=len(messages),
    )
