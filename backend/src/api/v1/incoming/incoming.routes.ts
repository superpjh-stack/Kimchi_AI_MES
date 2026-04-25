import { Router } from 'express';
import { incomingController } from './incoming.controller';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { createReceivingSchema, createInspectionSchema, acceptReceivingSchema } from './incoming.validator';

const router: Router = Router();

router.get('/', incomingController.findAll);
router.post('/', authorize('EXECUTIVE', 'MANAGER', 'OPERATOR'), validate(createReceivingSchema), incomingController.create);
router.get('/:id', incomingController.findById);
router.post('/:id/inspections', authorize('EXECUTIVE', 'MANAGER', 'QUALITY_MANAGER', 'OPERATOR'), validate(createInspectionSchema), incomingController.createInspection);
router.post('/:id/accept', authorize('EXECUTIVE', 'MANAGER'), validate(acceptReceivingSchema), incomingController.accept);
router.post('/:id/reject', authorize('EXECUTIVE', 'MANAGER'), incomingController.reject);

export default router;
