import { Router } from 'express';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { itemsController, partnersController, equipmentController, bomController } from './master.controller';
import {
  createItemSchema, updateItemSchema,
  createPartnerSchema, updatePartnerSchema,
  createEquipmentSchema, updateEquipmentSchema,
  upsertBomSchema,
} from './master.validator';

const router: Router = Router();

// Items
router.get('/items', itemsController.findAll);
router.get('/items/:id', itemsController.findById);
router.post('/items', authorize('EXECUTIVE', 'MANAGER'), validate(createItemSchema), itemsController.create);
router.patch('/items/:id', authorize('EXECUTIVE', 'MANAGER'), validate(updateItemSchema), itemsController.update);
router.delete('/items/:id', authorize('EXECUTIVE'), itemsController.delete);

// Partners
router.get('/partners', partnersController.findAll);
router.get('/partners/:id', partnersController.findById);
router.post('/partners', authorize('EXECUTIVE', 'MANAGER'), validate(createPartnerSchema), partnersController.create);
router.patch('/partners/:id', authorize('EXECUTIVE', 'MANAGER'), validate(updatePartnerSchema), partnersController.update);

// Equipment
router.get('/equipment', equipmentController.findAll);
router.get('/equipment/:id', equipmentController.findById);
router.post('/equipment', authorize('EXECUTIVE', 'MANAGER'), validate(createEquipmentSchema), equipmentController.create);
router.patch('/equipment/:id', authorize('EXECUTIVE', 'MANAGER'), validate(updateEquipmentSchema), equipmentController.update);

// BOM
router.get('/bom/:productId', bomController.findByProduct);
router.put('/bom/:productId', authorize('EXECUTIVE', 'MANAGER'), validate(upsertBomSchema), bomController.upsert);

export default router;
