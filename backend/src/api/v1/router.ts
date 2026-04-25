import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';

import authRoutes from './auth/auth.routes';
import usersRoutes from './users/users.routes';
import masterRoutes from './master/master.routes';
import incomingRoutes from './incoming/incoming.routes';
import inventoryRoutes from './inventory/inventory.routes';
import productionRoutes from './production/production.routes';
import qualityRoutes from './quality/quality.routes';
import shipmentRoutes from './shipment/shipment.routes';
import dashboardRoutes from './dashboard/dashboard.routes';
import aiRoutes from './ai/ai.routes';
import alertsRoutes from './alerts/alerts.routes';
import reportsRoutes from './reports/reports.routes';

const router: Router = Router();

router.use('/auth', authRoutes);
router.use('/users', authenticate, usersRoutes);
router.use('/master', authenticate, masterRoutes);
router.use('/incoming', authenticate, incomingRoutes);
router.use('/inventory', authenticate, inventoryRoutes);
router.use('/production', authenticate, productionRoutes);
router.use('/quality', authenticate, qualityRoutes);
router.use('/shipment', authenticate, shipmentRoutes);
router.use('/dashboard', authenticate, dashboardRoutes);
router.use('/ai', authenticate, aiRoutes);
router.use('/alerts', authenticate, alertsRoutes);
router.use('/reports', authenticate, reportsRoutes);

export default router;
