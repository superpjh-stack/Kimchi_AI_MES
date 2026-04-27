import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { dashboardRepository } from './dashboard.repository';

export const dashboardController = {
  getKpis: asyncHandler(async (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const kpis = await dashboardRepository.getKpis(date);
    res.json({ success: true, data: kpis });
  }),

  getInventory: asyncHandler(async (_req: Request, res: Response) => {
    const inventory = await dashboardRepository.getInventoryComposition();
    res.json({ success: true, data: inventory });
  }),

  getAnomalies: asyncHandler(async (req: Request, res: Response) => {
    const hours = parseInt(String(req.query.hours || '24'), 10);
    const stats = await dashboardRepository.getAnomalyTimeline(hours);
    res.json({ success: true, data: stats });
  }),

  getTrend: asyncHandler(async (req: Request, res: Response) => {
    const days = parseInt(String(req.query.days || '7'), 10);
    const trend = await dashboardRepository.getProductionTrend(days);
    res.json({ success: true, data: trend });
  }),

  getActivity: asyncHandler(async (_req: Request, res: Response) => {
    const activity = await dashboardRepository.getRecentActivity();
    res.json({ success: true, data: activity });
  }),
};
