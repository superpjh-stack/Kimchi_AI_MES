import { Router } from 'express';
import { qualityController } from './quality.controller';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { createQualityInspectionSchema } from './quality.validator';

const router: Router = Router();

router.get('/', qualityController.findAll);
router.post('/', authorize('EXECUTIVE', 'MANAGER', 'QUALITY_MANAGER', 'OPERATOR'), validate(createQualityInspectionSchema), qualityController.create);
router.get('/haccp/summary', qualityController.getHaccpSummary);
router.get('/haccp/failure-rate', qualityController.getCcpFailureRate);
router.get('/:id', qualityController.findById);

export default router;
