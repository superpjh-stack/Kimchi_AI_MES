import { Router } from 'express';
import { alertsController } from './alerts.controller';
import { validate } from '../../../middlewares/validate';
import { createAlertSchema } from './alerts.validator';

const router: Router = Router();

router.get('/', alertsController.findAll);
router.post('/', validate(createAlertSchema), alertsController.create);
router.get('/:id', alertsController.findById);
router.patch('/:id/acknowledge', alertsController.acknowledge);

export default router;
