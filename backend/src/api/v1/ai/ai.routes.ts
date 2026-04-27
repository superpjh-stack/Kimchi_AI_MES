import { Router } from 'express';
import { aiController } from './ai.controller';
import { validate } from '../../../middlewares/validate';
import { detectAnomalySchema, predictQualitySchema, chatSchema } from './ai.validator';

const router: Router = Router();

// ── Anomaly Detection ─────────────────────────────────────────────────────────
router.post('/anomaly/detect', validate(detectAnomalySchema), aiController.detectAnomaly);
router.post('/detect', validate(detectAnomalySchema), aiController.detectAnomaly);

// ── Anomaly Log (list/stats/actions) ─────────────────────────────────────────
// NOTE: specific paths must come before parameterized ones
router.get('/anomalies/recent', aiController.getRecentAnomalies);
router.get('/anomalies/stats', aiController.getAnomalyStats);
router.get('/anomalies', aiController.getAnomalyList);
router.post('/anomalies/:id/acknowledge', aiController.acknowledgeAnomaly);
router.post('/anomalies/:id/resolve', aiController.resolveAnomaly);

// Legacy path kept for backwards compat
router.get('/anomaly/history', aiController.getAnomalyHistory);

// ── Quality Prediction ────────────────────────────────────────────────────────
router.post('/quality/predict', validate(predictQualitySchema), aiController.predictQuality);
router.get('/quality-predictions', aiController.getQualityPredictions);

// ── Production Optimization ───────────────────────────────────────────────────
router.get('/production-optimizations', aiController.getProductionOptimizations);

// ── Chat ──────────────────────────────────────────────────────────────────────
router.get('/chat', aiController.getChatMessages);
router.post('/chat', validate(chatSchema), aiController.chat);

// ── Logs & Status ─────────────────────────────────────────────────────────────
router.get('/logs', aiController.getAgentLogs);
router.get('/status', aiController.getCircuitStatus);
router.get('/circuit-status', aiController.getCircuitStatus);

export default router;
