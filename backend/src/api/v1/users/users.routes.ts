import { Router } from 'express';
import { usersController } from './users.controller';
import { authorize } from '../../../middlewares/rbac';
import { validate } from '../../../middlewares/validate';
import { createUserSchema, updateUserSchema, changePasswordSchema } from './users.validator';

const router: Router = Router();

// Current user
router.get('/me', usersController.me);
router.patch('/me/password', validate(changePasswordSchema), usersController.changePassword);

// Admin-only routes
router.get('/', authorize('EXECUTIVE', 'MANAGER'), usersController.findAll);
router.post('/', authorize('EXECUTIVE'), validate(createUserSchema), usersController.create);
router.get('/:id', authorize('EXECUTIVE', 'MANAGER'), usersController.findById);
router.patch('/:id', authorize('EXECUTIVE'), validate(updateUserSchema), usersController.update);
router.delete('/:id', authorize('EXECUTIVE'), usersController.delete);

export default router;
