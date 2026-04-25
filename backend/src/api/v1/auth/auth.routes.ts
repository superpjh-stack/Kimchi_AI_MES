import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../../middlewares/validate';
import { authenticate } from '../../../middlewares/auth';
import { authLimiter } from '../../../middlewares/rateLimit';
import { loginSchema, refreshSchema } from './auth.validator';

const router: Router = Router();

router.post('/login', authLimiter, validate(loginSchema), authController.login);
// refreshToken can be in body OR httpOnly cookie — no strict body validation required
router.post('/refresh', authLimiter, authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
