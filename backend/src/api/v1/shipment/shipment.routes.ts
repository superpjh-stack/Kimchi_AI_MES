import { Router } from 'express';
import { shipmentController } from './shipment.controller';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { createShipmentSchema } from './shipment.validator';

const router: Router = Router();

router.get('/', shipmentController.findAll);
router.post('/', authorize('EXECUTIVE', 'MANAGER', 'OPERATOR'), validate(createShipmentSchema), shipmentController.create);
router.get('/:id', shipmentController.findById);
router.post('/:id/confirm', authorize('EXECUTIVE', 'MANAGER'), shipmentController.confirm);
router.post('/:id/cancel', authorize('EXECUTIVE', 'MANAGER'), shipmentController.cancel);

export default router;
