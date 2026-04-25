import json
import logging
import re
import uuid
from datetime import datetime

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Intent definitions with Korean keyword patterns
# ---------------------------------------------------------------------------
INTENTS: list[dict] = [
    {
        "name": "quality_inquiry",
        "patterns": [r"품질", r"pH", r"ph", r"염도", r"합격", r"불합격", r"등급", r"HACCP", r"haccp", r"CCP", r"검사"],
        "handler": "_handle_quality",
    },
    {
        "name": "anomaly_inquiry",
        "patterns": [r"이상", r"이상감지", r"알림", r"경보", r"센서", r"온도", r"이탈", r"비정상"],
        "handler": "_handle_anomaly",
    },
    {
        "name": "inventory_inquiry",
        "patterns": [r"재고", r"LOT", r"lot", r"보관", r"유통기한", r"FEFO", r"FIFO", r"부족"],
        "handler": "_handle_inventory",
    },
    {
        "name": "production_inquiry",
        "patterns": [r"생산", r"계획", r"실적", r"공정", r"수율", r"발효", r"절임", r"양념"],
        "handler": "_handle_production",
    },
    {
        "name": "shipment_inquiry",
        "patterns": [r"출하", r"납품", r"배송", r"거래처", r"주문"],
        "handler": "_handle_shipment",
    },
    {
        "name": "threshold_inquiry",
        "patterns": [r"기준", r"범위", r"규격", r"표준", r"한계"],
        "handler": "_handle_threshold",
    },
    {
        "name": "greeting",
        "patterns": [r"안녕", r"hello", r"hi", r"도움", r"도와", r"사용법", r"기능"],
        "handler": "_handle_greeting",
    },
]

# ---------------------------------------------------------------------------
# Knowledge base
# ---------------------------------------------------------------------------
KB = {
    "quality_standards": {
        "ph": {"normal": "4.2~4.8", "warning": "4.0~5.0", "unit": "pH"},
        "salt": {"normal": "1.5~3.0%", "warning": "1.8~2.8%", "unit": "%"},
        "temperature": {"normal": "0~5°C", "ccp": "CCP-3"},
        "coliform": {"normal": "10 CFU/g 이하", "ccp": "CCP-4"},
    },
    "lot_format": "KK-YYYYMMDD-{품목코드}-{순번} (예: KK-20260424-CABBAGE-001)",
    "ccp_list": [
        "CCP-1: 염도 (1.5~3.0%)",
        "CCP-2: pH (4.2~4.8)",
        "CCP-3: 보관온도 (0~5°C)",
        "CCP-4: 대장균 (10 CFU/g 이하)",
    ],
}


class ChatService:
    """
    Rule-based Korean MES AI assistant.
    Handles domain questions about quality, anomalies, inventory, and production.
    Optionally integrates with Claude API when ANTHROPIC_API_KEY is set.
    """

    def __init__(self, redis_client) -> None:
        self.redis = redis_client
        self._claude_available = self._check_claude()

    def _check_claude(self) -> bool:
        try:
            import anthropic  # noqa: F401
            import os
            return bool(os.getenv("ANTHROPIC_API_KEY"))
        except ImportError:
            return False

    async def chat(self, message: str, context: dict | None, session_id: str | None) -> dict:
        if not session_id:
            session_id = str(uuid.uuid4())

        # Save user message to history
        await self._save_message(session_id, "user", message)

        # Detect intent
        intent, confidence = self._detect_intent(message)

        # Generate reply
        if self._claude_available:
            reply = await self._claude_reply(message, context, session_id)
        else:
            reply = self._rule_reply(intent, message, context)

        suggestions = self._get_suggestions(intent)

        # Save assistant reply
        await self._save_message(session_id, "assistant", reply)

        return {
            "reply": reply,
            "intent": intent,
            "confidence": confidence,
            "suggestions": suggestions,
            "session_id": session_id,
        }

    def _detect_intent(self, message: str) -> tuple[str, float]:
        scores: dict[str, int] = {}
        for intent_def in INTENTS:
            name = intent_def["name"]
            score = sum(1 for p in intent_def["patterns"] if re.search(p, message, re.IGNORECASE))
            if score:
                scores[name] = score

        if not scores:
            return "unknown", 0.5

        best = max(scores, key=lambda k: scores[k])
        total = sum(scores.values())
        confidence = round(scores[best] / (total + 1), 2)
        return best, confidence

    def _rule_reply(self, intent: str, message: str, context: dict | None) -> str:
        handler_map = {d["name"]: d["handler"] for d in INTENTS}
        handler_name = handler_map.get(intent, "_handle_unknown")
        handler = getattr(self, handler_name, self._handle_unknown)
        return handler(message, context)

    # ------------------------------------------------------------------
    # Intent handlers
    # ------------------------------------------------------------------

    def _handle_quality(self, message: str, context: dict | None) -> str:
        if re.search(r"pH|ph", message):
            s = KB["quality_standards"]["ph"]
            return (
                f"**pH 기준**\n"
                f"- 정상 범위: {s['normal']}\n"
                f"- 경고 범위: {s['warning']}\n\n"
                f"pH는 HACCP CCP-2 항목입니다. 범위 이탈 시 즉시 발효 상태를 재검토하고 "
                f"출하를 중단해야 합니다.\n\n"
                f"💡 AI 품질 예측은 `/api/v1/quality/predict` 엔드포인트를 사용하세요."
            )
        if re.search(r"염도|소금", message):
            s = KB["quality_standards"]["salt"]
            return (
                f"**염도(염분) 기준**\n"
                f"- 정상 범위: {s['normal']}\n"
                f"- 경고 범위: {s['warning']}\n\n"
                f"염도는 HACCP CCP-1 항목으로 가장 중요한 품질 지표입니다. "
                f"절임 공정에서 염도를 정확히 맞추는 것이 핵심입니다."
            )
        if re.search(r"HACCP|haccp|CCP|ccp", message):
            ccps = "\n".join(f"  - {c}" for c in KB["ccp_list"])
            return (
                f"**HACCP CCP 목록**\n{ccps}\n\n"
                f"모든 CCP 항목은 검사 시 자동으로 기준값과 비교되어 합격/불합격이 판정됩니다. "
                f"이탈 시 시스템이 자동으로 담당자에게 알림을 발송합니다."
            )
        if re.search(r"합격|불합격|판정", message):
            return (
                "**품질 판정 기준**\n"
                "- **합격(PASS)**: 모든 검사항목이 정상 범위 이내\n"
                "- **조건부합격(CONDITIONAL)**: 경고 범위 이내, 추가 모니터링 필요\n"
                "- **불합격(FAIL)**: 1개 이상 항목이 기준 범위 이탈\n\n"
                "불합격 LOT은 자동으로 출하가 차단되며, 품질관리자 승인 없이는 출하할 수 없습니다."
            )
        return (
            "**품질 관리 주요 기능**\n"
            "- pH 적정 범위: 4.2~4.8\n"
            "- 염도 적정 범위: 1.5~3.0%\n"
            "- HACCP CCP 4개 항목 자동 모니터링\n"
            "- AI 품질등급 예측 (A/B/C/F)\n\n"
            "더 구체적인 질문을 해주시면 상세히 안내해 드리겠습니다."
        )

    def _handle_anomaly(self, message: str, context: dict | None) -> str:
        if re.search(r"온도", message):
            return (
                "**온도 이상 감지**\n"
                "- 냉장창고 정상 범위: 0~5°C\n"
                "- 발효실 정상 범위: 0~10°C\n"
                "- 절임조 정상 범위: 15~25°C\n\n"
                "온도 이탈 시 AI가 즉시 감지하여 담당자에게 실시간 알림을 발송합니다. "
                "동일 설비에서 10분 이내 중복 알림은 차단됩니다(중복제거 로직).\n\n"
                "💡 **Circuit Breaker**: AI 서비스 3회 연속 오류 시 30초간 규칙 기반 감지로 전환됩니다."
            )
        if re.search(r"센서", message):
            return (
                "**모니터링 센서 목록**\n"
                "- 온도(temperature): °C\n"
                "- pH: pH 단위\n"
                "- 습도(humidity): %\n"
                "- 압력(pressure): atm\n"
                "- 염도(salt_concentration): %\n\n"
                "Isolation Forest 알고리즘으로 다변량 이상 감지를 수행합니다. "
                "정상 데이터로 훈련되어 있어 라벨 없이도 이상을 탐지합니다."
            )
        return (
            "**AI 이상감지 시스템**\n"
            "- 알고리즘: Isolation Forest (비지도 학습)\n"
            "- 대상: 6개 설비 (절임조1/2호, 양념믹서, 포장기, 냉장숙성고, 냉장창고A)\n"
            "- 심각도: 정상 / 주의 / 위험 3단계\n"
            "- 응답 시간: 수 ms 이내\n"
            "- Fallback: AI 장애 시 규칙 기반(온도>25°C, pH<3.5) 자동 전환\n\n"
            "실시간 대시보드에서 WebSocket으로 이상 이벤트를 수신할 수 있습니다."
        )

    def _handle_inventory(self, message: str, context: dict | None) -> str:
        if re.search(r"LOT|lot", message):
            return (
                f"**LOT 번호 형식**\n"
                f"`{KB['lot_format']}`\n\n"
                f"LOT은 입고 승인 시 자동으로 채번됩니다. "
                f"동일 품목, 동일 날짜의 LOT은 순번(NNN)으로 구분됩니다.\n\n"
                f"**추적성**: 각 LOT은 입고 → 재고 → 생산 → 출하까지 전 이력이 추적됩니다."
            )
        if re.search(r"FEFO|FIFO|유통기한", message):
            return (
                "**재고 출고 원칙**\n"
                "- **원부자재**: FIFO (선입선출) — 먼저 입고된 LOT부터 사용\n"
                "- **완제품**: FEFO (선출유통기한) — 유통기한이 빠른 LOT부터 출하\n\n"
                "출하 확정 시 시스템이 자동으로 FIFO/FEFO 순서로 재고를 차감합니다. "
                "`SELECT ... FOR UPDATE`로 동시 출하 경합을 방지합니다."
            )
        if re.search(r"부족", message):
            return (
                "**재고 부족 알림**\n"
                "재고가 안전재고 이하로 떨어지면:\n"
                "1. 대시보드에 빨간색 경고 배지 표시\n"
                "2. 담당자에게 WebSocket 실시간 알림 발송\n"
                "3. 부족 재고 목록을 재고 현황 페이지에서 필터링 가능\n\n"
                "안전재고 기준은 품목 마스터에서 설정할 수 있습니다."
            )
        return (
            "**재고 관리 기능**\n"
            "- LOT 단위 추적 (KK-YYYYMMDD-품목코드-순번)\n"
            "- FEFO/FIFO 자동 출고 순서 관리\n"
            "- 유통기한 임박 알림\n"
            "- 실시간 재고 현황 대시보드\n"
            "- 재고 조정 이력 감사 추적\n\n"
            "구체적인 질문을 해주시면 자세히 안내해 드리겠습니다."
        )

    def _handle_production(self, message: str, context: dict | None) -> str:
        if re.search(r"발효", message):
            return (
                "**발효 공정 모니터링**\n"
                "- 발효 온도: 0~10°C (HACCP CCP-3)\n"
                "- 발효 기간: 포기김치 약 30일, 깍두기 약 14일\n"
                "- pH 변화 추적: 발효 진행에 따라 4.8 → 4.2로 감소\n\n"
                "LSTM Autoencoder 모델로 발효 패턴의 시계열 이상을 감지합니다."
            )
        if re.search(r"수율", message):
            return (
                "**생산 수율 관리**\n"
                "- 수율 = 실제생산량 / 계획생산량 × 100%\n"
                "- 불량률 = (생산량 - 양품수량) / 생산량 × 100%\n"
                "- KPI 목표: 불량률 1.5% 이하\n\n"
                "일별 생산 KPI는 대시보드에서 실시간으로 확인할 수 있으며, "
                "Random Forest 모델로 생산 수율을 예측합니다."
            )
        return (
            "**생산 관리 기능**\n"
            "- 생산 계획 등록 및 BOM 기반 자재 소요 산출\n"
            "- 생산 실적 등록 및 LOT 자동 채번\n"
            "- 발효 공정 센서 모니터링\n"
            "- AI 수율 예측\n"
            "- 입고 → 생산 → 출하 완전 추적성(Traceability)\n\n"
            "어떤 생산 관련 정보가 필요하신가요?"
        )

    def _handle_shipment(self, message: str, context: dict | None) -> str:
        return (
            "**출하 관리 기능**\n"
            "- 출하 등록 → 확정 → 완료 단계별 관리\n"
            "- 출하 확정 시 FIFO 재고 자동 차감\n"
            "- 불합격 LOT 출하 자동 차단\n"
            "- 거래처별 출하 이력 조회\n\n"
            "출하 확정 전 반드시 품질 검사 결과를 확인하세요. "
            "HACCP 불합격 LOT은 시스템에서 자동으로 출하를 차단합니다."
        )

    def _handle_threshold(self, message: str, context: dict | None) -> str:
        ccps = "\n".join(f"  - {c}" for c in KB["ccp_list"])
        return (
            f"**꽃순이김치 품질 기준값**\n\n"
            f"**HACCP CCP 기준**\n{ccps}\n\n"
            f"**일반 품질 기준**\n"
            f"  - 중량: 2kg 포장 ±40g, 10kg 포장 ±200g\n"
            f"  - 외관: 이물 혼입, 포장 불량 없을 것\n\n"
            f"기준값은 품질기준 마스터에서 관리자가 변경할 수 있습니다."
        )

    def _handle_greeting(self, message: str, context: dict | None) -> str:
        return (
            "안녕하세요! 꽃순이김치 AI MES 어시스턴트입니다.\n\n"
            "다음과 같은 질문을 도와드릴 수 있습니다:\n"
            "- **품질**: pH, 염도, HACCP CCP 기준 안내\n"
            "- **이상감지**: 센서 이상, AI 감지 알고리즘 설명\n"
            "- **재고**: LOT 추적, FEFO/FIFO 출고 원칙\n"
            "- **생산**: 발효 공정, 수율 관리\n"
            "- **출하**: 출하 프로세스, 품질 차단 정책\n\n"
            "궁금한 점을 자유롭게 질문해 주세요!"
        )

    def _handle_unknown(self, message: str, context: dict | None) -> str:
        return (
            "죄송합니다. 질문을 정확히 이해하지 못했습니다.\n\n"
            "다음 주제에 대해 질문해 주시면 도움을 드릴 수 있습니다:\n"
            "- 품질 기준 (pH, 염도, HACCP)\n"
            "- 이상감지 알림\n"
            "- 재고 및 LOT 관리\n"
            "- 생산 계획 및 실적\n"
            "- 출하 관리\n\n"
            "더 구체적으로 질문해 주시면 정확한 답변을 드리겠습니다."
        )

    def _get_suggestions(self, intent: str) -> list[str]:
        suggestions_map = {
            "quality_inquiry": ["HACCP CCP 기준을 알려줘", "pH 이탈 시 조치 방법은?", "품질 등급은 어떻게 결정돼?"],
            "anomaly_inquiry": ["센서 이상 시 어떻게 대응해?", "이상감지 알고리즘은 뭐야?", "Circuit Breaker가 뭐야?"],
            "inventory_inquiry": ["LOT 번호 형식은?", "FEFO 출고 원칙 설명해줘", "재고 부족 알림 기준은?"],
            "production_inquiry": ["발효 공정 온도 기준은?", "수율 KPI 목표는?", "생산 LOT 채번 방식은?"],
            "shipment_inquiry": ["출하 확정 시 재고 차감 방식은?", "불합격 LOT 출하 차단 설명해줘"],
            "threshold_inquiry": ["pH 기준값 알려줘", "HACCP CCP 전체 목록은?"],
            "greeting": ["품질 기준 알려줘", "이상감지 설명해줘", "LOT 추적 방법은?"],
            "unknown": ["품질 기준 알려줘", "이상감지 알림 설명해줘", "재고 관리 기능은?"],
        }
        return suggestions_map.get(intent, [])

    async def _claude_reply(self, message: str, context: dict | None, session_id: str) -> str:
        """Use Anthropic Claude API for more natural responses."""
        try:
            import anthropic

            history = await self.get_history(session_id, limit=10)
            messages = [{"role": m["role"], "content": m["content"]} for m in history[-10:]]
            if not messages or messages[-1]["role"] != "user":
                messages.append({"role": "user", "content": message})

            client = anthropic.Anthropic()
            response = client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=1024,
                system=(
                    "당신은 꽃순이김치 AI MES(제조실행시스템)의 AI 어시스턴트입니다. "
                    "김치 제조 공정, 품질 관리(HACCP), 재고 관리, 생산 계획, 이상감지에 대해 "
                    "전문적으로 답변합니다. 한국어로 답변하되 핵심만 간결하게 설명하세요. "
                    "pH 기준: 4.2~4.8, 염도: 1.5~3.0%, 보관온도: 0~5°C (HACCP CCP-3)."
                ),
                messages=messages,
            )
            return response.content[0].text
        except Exception as exc:
            logger.warning("Claude API call failed, falling back to rules: %s", exc)
            intent, _ = self._detect_intent(message)
            return self._rule_reply(intent, message, context)

    async def get_history(self, session_id: str, limit: int = 20) -> list[dict]:
        try:
            key = f"chat:history:{session_id}"
            raw = await self.redis.lrange(key, -limit * 2, -1)
            messages = []
            for item in raw:
                try:
                    messages.append(json.loads(item))
                except json.JSONDecodeError:
                    pass
            return messages
        except Exception as exc:
            logger.warning("Failed to get chat history: %s", exc)
            return []

    async def _save_message(self, session_id: str, role: str, content: str) -> None:
        try:
            key = f"chat:history:{session_id}"
            payload = json.dumps({
                "role": role,
                "content": content,
                "timestamp": datetime.utcnow().isoformat(),
            })
            await self.redis.rpush(key, payload)
            await self.redis.expire(key, 86400)  # 24 hour TTL
        except Exception as exc:
            logger.warning("Failed to save chat message: %s", exc)
