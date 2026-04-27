import { config } from '../../../config/env';
import { logger } from '../../../config/logger';
import { query } from '../../../config/database';
import type { DetectAnomalyInput, PredictQualityInput, ChatInput } from './ai.validator';

// ─── Circuit Breaker ──────────────────────────────────────────────────────────

interface CircuitBreakerState {
  failures: number;
  lastFailureTime: number;
  isOpen: boolean;
}

const circuitBreaker: CircuitBreakerState = {
  failures: 0,
  lastFailureTime: 0,
  isOpen: false,
};

const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 30 * 1000;

function checkCircuit(): boolean {
  if (!circuitBreaker.isOpen) return true;

  const elapsed = Date.now() - circuitBreaker.lastFailureTime;
  if (elapsed >= COOLDOWN_MS) {
    circuitBreaker.isOpen = false;
    circuitBreaker.failures = 0;
    logger.info('Circuit breaker: attempting recovery (half-open)');
    return true;
  }

  return false;
}

function recordSuccess(): void {
  circuitBreaker.failures = 0;
  circuitBreaker.isOpen = false;
}

function recordFailure(): void {
  circuitBreaker.failures += 1;
  circuitBreaker.lastFailureTime = Date.now();
  if (circuitBreaker.failures >= FAILURE_THRESHOLD) {
    circuitBreaker.isOpen = true;
    logger.warn(`Circuit breaker: OPEN after ${FAILURE_THRESHOLD} failures. Cooldown: ${COOLDOWN_MS / 1000}s`);
  }
}

// ─── Rule-based Fallback ──────────────────────────────────────────────────────

function ruleBased(input: DetectAnomalyInput): {
  isAnomaly: boolean;
  reasons: string[];
  severity: 'normal' | 'caution' | 'danger';
} {
  const reasons: string[] = [];

  if (input.temperature > 25) reasons.push(`온도 초과: ${input.temperature}°C > 25°C`);
  if (input.phLevel < 3.5 || input.phLevel > 5.0) reasons.push(`pH 이상: ${input.phLevel} (정상범위: 3.5–5.0)`);
  if (input.humidity > 80) reasons.push(`습도 초과: ${input.humidity}% > 80%`);
  if (input.saltConcentration > 5.0) reasons.push(`염도 초과: ${input.saltConcentration}%`);

  const isAnomaly = reasons.length > 0;
  const severity: 'normal' | 'caution' | 'danger' =
    reasons.length >= 2 ? 'danger' : isAnomaly ? 'caution' : 'normal';

  return { isAnomaly, reasons, severity };
}

// ─── FastAPI Proxy ────────────────────────────────────────────────────────────

async function proxyToAI<T>(path: string, method: string, body?: unknown): Promise<T> {
  if (!checkCircuit()) {
    throw new Error('Circuit breaker is OPEN — AI service unavailable');
  }

  const url = `${config.AI_SERVICE_URL}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Token': config.INTERNAL_TOKEN,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`AI service responded with ${response.status}`);
    }

    recordSuccess();
    return response.json() as Promise<T>;
  } catch (err) {
    clearTimeout(timeout);
    recordFailure();
    throw err;
  }
}

// ─── FastAPI response shapes ───────────────────────────────────────────────────

interface AnomalyDetectResponse {
  equipment_id: string;
  is_anomaly: boolean;
  anomaly_score: number;
  severity: 'normal' | 'caution' | 'danger';
  deduplicated: boolean;
  timestamp: string;
  sensor_data: Record<string, number>;
}

interface QualityPredictResponse {
  lot_number: string;
  predicted_grade: 'A' | 'B' | 'C' | 'F';
  confidence: number;
  recommendation: string;
}

interface ChatResponse {
  reply: string;
  session_id?: string;
}

// ─── Service Methods ──────────────────────────────────────────────────────────

export const aiService = {
  async detectAnomaly(input: DetectAnomalyInput) {
    try {
      // Send flat snake_case payload as FastAPI expects
      const payload = {
        equipment_id: input.equipmentId,
        temperature: input.temperature,
        ph_level: input.phLevel,
        humidity: input.humidity,
        pressure: input.pressure,
        salt_concentration: input.saltConcentration,
        ...(input.timestamp ? { timestamp: input.timestamp } : {}),
      };

      const raw = await proxyToAI<AnomalyDetectResponse>('/api/v1/anomaly/detect', 'POST', payload);

      // Map FastAPI snake_case response → camelCase for frontend
      return {
        source: 'ai' as const,
        isAnomaly: raw.is_anomaly,
        confidence: raw.anomaly_score,
        severity: raw.severity,
        deduplicated: raw.deduplicated,
        timestamp: raw.timestamp,
      };
    } catch (err) {
      logger.warn('AI service unavailable for anomaly detection, using rule-based fallback', {
        error: (err as Error).message,
      });

      const fallback = ruleBased(input);
      return {
        source: 'fallback' as const,
        isAnomaly: fallback.isAnomaly,
        confidence: 1.0,
        severity: fallback.severity,
        reasons: fallback.reasons,
        deduplicated: false,
        timestamp: new Date().toISOString(),
      };
    }
  },

  async getAnomalyHistory({ offset, limit, severity }: { offset: number; limit: number; severity?: string }) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (severity) {
      conditions.push(`al.severity = $${idx++}`);
      params.push(severity);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM anomaly_log al ${where}`,
      params
    );

    const dataParams = [...params, limit, offset];
    const dataResult = await query(
      `SELECT al.*, e.equipment_name
       FROM anomaly_log al
       LEFT JOIN equipment e ON e.equipment_id = al.equipment_id
       ${where}
       ORDER BY al.detected_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      dataParams
    );

    return {
      data: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  },

  async predictQuality(input: PredictQualityInput) {
    try {
      // Map camelCase input → FastAPI snake_case payload
      const payload = {
        lot_number: input.lotNo,
        ph_level: input.phLevel,
        salt_concentration: input.saltConcentration,
        temperature: input.temperature,
        fermentation_days: input.fermentationDays,
        appearance_score: input.appearanceScore ?? 7.0,
      };

      const raw = await proxyToAI<QualityPredictResponse>('/api/v1/quality/predict', 'POST', payload);

      return {
        source: 'ai' as const,
        predictedGrade: raw.predicted_grade,
        confidence: raw.confidence,
        recommendation: raw.recommendation,
      };
    } catch (err) {
      logger.warn('AI service unavailable for quality prediction', {
        error: (err as Error).message,
      });

      return {
        source: 'fallback' as const,
        predictedGrade: 'B' as const,
        confidence: 0.5,
        recommendation: 'AI 서비스 연결 불가 - 수동 검사를 진행하세요',
      };
    }
  },

  async chat(input: ChatInput) {
    // FastAPI chat endpoint uses trailing slash: POST /api/v1/chat/
    const payload = {
      message: input.message,
      context: input.context ?? {},
    };

    const raw = await proxyToAI<ChatResponse>('/api/v1/chat/', 'POST', payload);
    return {
      reply: raw.reply,
      sessionId: raw.session_id,
    };
  },

  getCircuitBreakerStatus() {
    return {
      status: circuitBreaker.isOpen ? 'circuit_open' : 'healthy',
      circuitBreakerState: circuitBreaker.isOpen ? 'open' : 'closed',
      isOpen: circuitBreaker.isOpen,
      failures: circuitBreaker.failures,
      lastCheck: new Date().toISOString(),
      responseTime: 0,
      lastFailureTime: circuitBreaker.lastFailureTime
        ? new Date(circuitBreaker.lastFailureTime).toISOString()
        : null,
    };
  },

  async getAnomalyList({
    offset,
    limit,
    severity,
    status,
    startDate,
    endDate,
  }: {
    offset: number;
    limit: number;
    severity?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const conditions: string[] = ['al.is_deleted = FALSE'];
    const params: unknown[] = [];
    let idx = 1;

    if (severity) { conditions.push(`al.severity = $${idx++}`); params.push(severity); }

    // Map frontend status values to DB enum values
    if (status) {
      const dbStatus = status === 'OPEN' ? 'ACTIVE' : status === 'FALSE_POSITIVE' ? 'IGNORED' : status;
      conditions.push(`al.status = $${idx++}`);
      params.push(dbStatus);
    }
    if (startDate) { conditions.push(`al.detected_at >= $${idx++}`); params.push(startDate); }
    if (endDate) { conditions.push(`al.detected_at <= $${idx++}`); params.push(endDate); }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM anomaly_log al ${where}`,
      params
    );

    const rows = await query(
      `SELECT al.anomaly_id, al.detected_at, al.severity, al.status,
              al.anomaly_type, al.title, al.description,
              al.confidence_score, al.sensor_data,
              al.acknowledged_at, al.resolved_at,
              al.equipment_id,
              e.equipment_name, e.equipment_code
       FROM anomaly_log al
       LEFT JOIN equipment e ON e.equipment_id = al.equipment_id
       ${where}
       ORDER BY al.detected_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    );

    return {
      data: rows.rows.map(mapAnomalyRow),
      total: parseInt(countResult.rows[0]?.count ?? '0', 10),
    };
  },

  async getRecentAnomalies(limit: number) {
    const rows = await query(
      `SELECT al.anomaly_id, al.detected_at, al.severity, al.status,
              al.anomaly_type, al.title, al.description,
              al.confidence_score, al.sensor_data,
              al.acknowledged_at, al.resolved_at,
              al.equipment_id,
              e.equipment_name, e.equipment_code
       FROM anomaly_log al
       LEFT JOIN equipment e ON e.equipment_id = al.equipment_id
       WHERE al.is_deleted = FALSE
       ORDER BY al.detected_at DESC
       LIMIT $1`,
      [limit]
    );
    return rows.rows.map(mapAnomalyRow);
  },

  async getAnomalyStats() {
    const result = await query(
      `SELECT
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE status = 'ACTIVE') AS open,
         COUNT(*) FILTER (WHERE status = 'ACKNOWLEDGED') AS acknowledged,
         COUNT(*) FILTER (WHERE status = 'RESOLVED') AS resolved,
         COUNT(*) FILTER (WHERE severity = 'CRITICAL') AS critical_count,
         json_object_agg(severity, cnt) AS by_severity
       FROM (
         SELECT severity, status, COUNT(*) AS cnt
         FROM anomaly_log
         WHERE is_deleted = FALSE
         GROUP BY severity, status
       ) sub`
    );
    const r = result.rows[0] ?? {};
    return {
      total: parseInt(r.total ?? '0', 10),
      open: parseInt(r.open ?? '0', 10),
      acknowledged: parseInt(r.acknowledged ?? '0', 10),
      resolved: parseInt(r.resolved ?? '0', 10),
      criticalCount: parseInt(r.critical_count ?? '0', 10),
      bySeverity: r.by_severity ?? {},
    };
  },

  async acknowledgeAnomaly(id: string, userId: string) {
    const result = await query(
      `UPDATE anomaly_log
       SET status = 'ACKNOWLEDGED', acknowledged_at = NOW(), acknowledged_by = $2, updated_at = NOW()
       WHERE anomaly_id = $1 AND is_deleted = FALSE
       RETURNING anomaly_id, status, acknowledged_at`,
      [id, userId]
    );
    if (!result.rows[0]) throw new Error('Anomaly not found');
    return result.rows[0];
  },

  async resolveAnomaly(id: string, userId: string, resolution: string) {
    const result = await query(
      `UPDATE anomaly_log
       SET status = 'RESOLVED', resolved_at = NOW(), resolved_by = $2, resolve_action = $3, updated_at = NOW()
       WHERE anomaly_id = $1 AND is_deleted = FALSE
       RETURNING anomaly_id, status, resolved_at`,
      [id, userId, resolution]
    );
    if (!result.rows[0]) throw new Error('Anomaly not found');
    return result.rows[0];
  },

  async getQualityPredictions({ offset, limit }: { offset: number; limit: number }) {
    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM quality_prediction_log WHERE is_deleted = FALSE`
    );
    const rows = await query(
      `SELECT prediction_id, lot_id, lot_number, predicted_grade, confidence, factors, predicted_at, actual_grade
       FROM quality_prediction_log
       WHERE is_deleted = FALSE
       ORDER BY predicted_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return {
      data: rows.rows.map((r: {
        prediction_id: string; lot_id: string; lot_number: string;
        predicted_grade: string; confidence: string; factors: string[];
        predicted_at: string; actual_grade: string | null;
      }) => ({
        id: String(r.prediction_id),
        lotId: String(r.lot_id ?? ''),
        lotNumber: r.lot_number,
        predictedGrade: r.predicted_grade,
        confidence: parseFloat(r.confidence),
        factors: r.factors ?? [],
        predictedAt: r.predicted_at,
        actualGrade: r.actual_grade ?? undefined,
      })),
      total: parseInt(countResult.rows[0]?.count ?? '0', 10),
    };
  },

  async getProductionOptimizations() {
    return [];
  },

  async getChatMessages({ offset, limit, userId }: { offset: number; limit: number; userId?: string }) {
    const conditions = userId ? ['user_id = $1'] : [];
    const params: unknown[] = userId ? [userId] : [];
    let idx = params.length + 1;
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM ai_chat_log ${where}`,
      params
    );
    const rows = await query(
      `SELECT chat_id, user_id, role, content, context, created_at
       FROM ai_chat_log ${where}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    );
    return {
      data: rows.rows.map((r: {
        chat_id: string; user_id: string; role: string; content: string; context: unknown; created_at: string;
      }) => ({
        id: String(r.chat_id),
        userId: String(r.user_id ?? ''),
        role: r.role,
        content: r.content,
        context: r.context,
        createdAt: r.created_at,
      })),
      total: parseInt(countResult.rows[0]?.count ?? '0', 10),
    };
  },

  async saveChatMessage(userId: string, role: 'user' | 'assistant', content: string, context?: unknown) {
    const result = await query(
      `INSERT INTO ai_chat_log (user_id, role, content, context)
       VALUES ($1, $2, $3, $4)
       RETURNING chat_id, role, content, created_at`,
      [userId, role, content, JSON.stringify(context ?? {})]
    );
    return result.rows[0];
  },

  async getAgentLogs({ offset, limit, agentType }: { offset: number; limit: number; agentType?: string }) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (agentType) { conditions.push(`agent_type = $${idx++}`); params.push(agentType); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) FROM ai_agent_log ${where}`,
      params
    );
    const rows = await query(
      `SELECT log_id, agent_type, action, input_summary, output_summary, processing_time_ms, status, created_at
       FROM ai_agent_log ${where}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...params, limit, offset]
    );
    return {
      data: rows.rows.map((r: {
        log_id: string; agent_type: string; action: string;
        input_summary: string; output_summary: string;
        processing_time_ms: number; status: string; created_at: string;
      }) => ({
        id: String(r.log_id),
        agentType: r.agent_type,
        action: r.action,
        inputSummary: r.input_summary,
        outputSummary: r.output_summary,
        processingTimeMs: r.processing_time_ms,
        status: r.status,
        createdAt: r.created_at,
      })),
      total: parseInt(countResult.rows[0]?.count ?? '0', 10),
    };
  },
};

function mapAnomalyRow(r: {
  anomaly_id: string; detected_at: string; severity: string; status: string;
  anomaly_type: string; title: string; description: string;
  confidence_score: string; sensor_data: Record<string, unknown>;
  acknowledged_at: string | null; resolved_at: string | null;
  equipment_id: string | null; equipment_name: string | null; equipment_code: string | null;
  created_at?: string;
}) {
  const statusMap: Record<string, string> = {
    ACTIVE: 'OPEN', ACKNOWLEDGED: 'ACKNOWLEDGED', RESOLVED: 'RESOLVED', IGNORED: 'FALSE_POSITIVE',
  };
  return {
    id: String(r.anomaly_id),
    equipmentId: r.equipment_id ? String(r.equipment_id) : '',
    equipment: {
      id: r.equipment_id ? String(r.equipment_id) : '',
      code: r.equipment_code ?? '',
      name: r.equipment_name ?? '미상',
    },
    sensorType: r.anomaly_type,
    detectedValue: parseFloat(String(r.sensor_data?.detected_value ?? r.confidence_score ?? 0)),
    threshold: parseFloat(String(r.sensor_data?.threshold ?? 0)),
    severity: r.severity,
    status: statusMap[r.status] ?? r.status,
    description: r.description,
    notes: r.description,
    detectedAt: r.detected_at,
    acknowledgedAt: r.acknowledged_at ?? undefined,
    resolvedAt: r.resolved_at ?? undefined,
    createdAt: r.created_at ?? r.detected_at,
  };
}
