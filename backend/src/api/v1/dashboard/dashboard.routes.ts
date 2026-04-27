import { Router } from 'express';
import { dashboardController } from './dashboard.controller';

const router: Router = Router();

router.get('/kpis', dashboardController.getKpis);
router.get('/inventory-status', dashboardController.getInventory);
router.get('/anomaly-stats', dashboardController.getAnomalies);
router.get('/production-trend', dashboardController.getTrend);
router.get('/activity', dashboardController.getActivity);

export default router;
