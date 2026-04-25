import { Router } from 'express';
import { reportsController } from './reports.controller';

const router: Router = Router();

router.get('/daily', reportsController.getDailyReport);
router.get('/monthly', reportsController.getMonthlyReport);
router.get('/kpi', reportsController.getKpiReport);

export default router;
