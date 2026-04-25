import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { qualityService } from './quality.service';

export const qualityController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await qualityService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const inspection = await qualityService.findById(req.params.id);
    res.json({ success: true, data: inspection });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const inspection = await qualityService.createInspection({
      ...req.body,
      inspectorId: req.user!.id,
    });
    res.status(201).json({ success: true, data: inspection });
  }),

  getHaccpSummary: asyncHandler(async (req: Request, res: Response) => {
    const dateFrom = (req.query.dateFrom as string) || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dateTo = (req.query.dateTo as string) || new Date().toISOString().split('T')[0];
    const summary = await qualityService.getHaccpSummary(dateFrom, dateTo);
    res.json({ success: true, data: summary });
  }),

  getCcpFailureRate: asyncHandler(async (req: Request, res: Response) => {
    const period = (req.query.period as string) || 'daily';
    const stats = await qualityService.getCcpFailureRate(period);
    res.json({ success: true, data: stats });
  }),
};
