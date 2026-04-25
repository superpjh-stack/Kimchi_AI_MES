import { Router } from 'express';
import { inventoryController } from './inventory.controller';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { adjustStockSchema } from './inventory.validator';

const router: Router = Router();

router.get('/', inventoryController.findAll);
router.get('/lots/:itemId', inventoryController.findLots);
router.get('/:id', inventoryController.findById);
router.post('/:id/adjust', authorize('EXECUTIVE', 'MANAGER'), validate(adjustStockSchema), inventoryController.adjustStock);

export default router;
