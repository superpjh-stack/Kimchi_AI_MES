import { Router } from 'express';
import { productionController } from './production.controller';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { createPlanSchema, updatePlanStatusSchema, createResultSchema } from './production.validator';

const router: Router = Router();

router.get('/plans', productionController.findAllPlans);
router.post('/plans', authorize('EXECUTIVE', 'MANAGER'), validate(createPlanSchema), productionController.createPlan);
router.get('/plans/:id', productionController.findPlanById);
router.patch('/plans/:id/status', authorize('EXECUTIVE', 'MANAGER', 'OPERATOR'), validate(updatePlanStatusSchema), productionController.updatePlanStatus);
router.post('/plans/:planId/results', authorize('EXECUTIVE', 'MANAGER', 'OPERATOR'), validate(createResultSchema), productionController.createResult);

router.get('/results/:id', productionController.findResultById);
router.get('/results/:resultId/traceability', productionController.getTraceability);

export default router;
