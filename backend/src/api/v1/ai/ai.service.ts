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
      isOpen: circuitBreaker.isOpen,
      failures: circuitBreaker.failures,
      lastFailureTime: circuitBreaker.lastFailureTime
        ? new Date(circuitBreaker.lastFailureTime).toISOString()
        : null,
    };
  },
};
