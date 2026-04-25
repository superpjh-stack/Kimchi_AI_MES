import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { reportsRepository } from './reports.repository';
import { ValidationError } from '../../../utils/AppError';

export const reportsController = {
  getDailyReport: asyncHandler(async (req: Request, res: Response) => {
    const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const report = await reportsRepository.getDailyReport(date);
    res.json({ success: true, data: report });
  }),

  getMonthlyReport: asyncHandler(async (req: Request, res: Response) => {
    const year = parseInt(String(req.query.year || new Date().getFullYear()), 10);
    const month = parseInt(String(req.query.month || new Date().getMonth() + 1), 10);

    if (month < 1 || month > 12) {
      throw new ValidationError('월은 1~12 사이의 값이어야 합니다');
    }

    const report = await reportsRepository.getMonthlyReport(year, month);
    res.json({ success: true, data: report });
  }),

  getKpiReport: asyncHandler(async (req: Request, res: Response) => {
    const dateFrom = (req.query.dateFrom as string) || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dateTo = (req.query.dateTo as string) || new Date().toISOString().split('T')[0];
    const report = await reportsRepository.getKpiReport(dateFrom, dateTo);
    res.json({ success: true, data: report });
  }),
};
