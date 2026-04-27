-- ============================================================
-- V5: AI 서비스 전용 테이블 추가
-- ============================================================

-- 1. 품질 예측 로그
CREATE TABLE IF NOT EXISTS quality_prediction_log (
    prediction_id   BIGSERIAL       NOT NULL,
    lot_id          BIGINT,
    lot_number      VARCHAR(30)     NOT NULL,
    predicted_grade VARCHAR(4)      NOT NULL CHECK (predicted_grade IN ('A', 'B', 'C', 'FAIL')),
    confidence      NUMERIC(5,2)    NOT NULL DEFAULT 0 CHECK (confidence BETWEEN 0 AND 100),
    factors         TEXT[]          NOT NULL DEFAULT '{}',
    ai_model        VARCHAR(100),
    predicted_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actual_grade    VARCHAR(4),
    is_deleted      BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (prediction_id)
);
CREATE INDEX idx_qpred_predicted_at ON quality_prediction_log (predicted_at DESC);
CREATE INDEX idx_qpred_lot ON quality_prediction_log (lot_number);
COMMENT ON TABLE quality_prediction_log IS 'AI 품질 등급 예측 이력 - ML 모델 신뢰도/실제등급 비교 추적';

-- 2. AI 채팅 로그
CREATE TABLE IF NOT EXISTS ai_chat_log (
    chat_id     BIGSERIAL   NOT NULL,
    user_id     BIGINT      REFERENCES users(user_id),
    role        VARCHAR(10) NOT NULL CHECK (role IN ('user', 'assistant')),
    content     TEXT        NOT NULL,
    context     JSONB       DEFAULT '{}',
    created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (chat_id)
);
CREATE INDEX idx_chat_user ON ai_chat_log (user_id, created_at DESC);
COMMENT ON TABLE ai_chat_log IS 'AI 챗봇 대화 이력';

-- 3. AI 에이전트 실행 로그
CREATE TABLE IF NOT EXISTS ai_agent_log (
    log_id              BIGSERIAL   NOT NULL,
    agent_type          VARCHAR(20) NOT NULL CHECK (agent_type IN ('anomaly', 'quality', 'production', 'chat')),
    action              VARCHAR(100) NOT NULL,
    input_summary       TEXT,
    output_summary      TEXT,
    processing_time_ms  INTEGER,
    status              VARCHAR(10) NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('SUCCESS', 'FAILURE', 'PENDING')),
    created_at          TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (log_id)
);
CREATE INDEX idx_agentlog_type ON ai_agent_log (agent_type, created_at DESC);
CREATE INDEX idx_agentlog_status ON ai_agent_log (status);
COMMENT ON TABLE ai_agent_log IS 'AI 에이전트 실행 이력 - 이상감지/품질예측/생산최적화/챗봇 처리 추적';

DO $$
BEGIN
    RAISE NOTICE 'V5 완료: quality_prediction_log, ai_chat_log, ai_agent_log 생성';
END $$;
