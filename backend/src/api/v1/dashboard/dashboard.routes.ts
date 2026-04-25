import { Router } from 'express';
import { dashboardController } from './dashboard.controller';

const router: Router = Router();

router.get('/kpis', dashboardController.getKpis);
router.get('/inventory', dashboardController.getInventory);
router.get('/anomalies', dashboardController.getAnomalies);
router.get('/trend', dashboardController.getTrend);
router.get('/activity', dashboardController.getActivity);

export default router;
