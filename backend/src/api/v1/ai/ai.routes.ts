import { Router } from 'express';
import { aiController } from './ai.controller';
import { validate } from '../../../middlewares/validate';
import { detectAnomalySchema, predictQualitySchema, chatSchema } from './ai.validator';

const router: Router = Router();

router.post('/anomaly/detect', validate(detectAnomalySchema), aiController.detectAnomaly);
router.get('/anomaly/history', aiController.getAnomalyHistory);
router.post('/quality/predict', validate(predictQualitySchema), aiController.predictQuality);
router.post('/chat', validate(chatSchema), aiController.chat);
router.get('/circuit-status', aiController.getCircuitStatus);

export default router;
