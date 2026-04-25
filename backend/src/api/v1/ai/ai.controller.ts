import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { aiService } from './ai.service';

export const aiController = {
  detectAnomaly: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.detectAnomaly(req.body);
    res.json({ success: true, data: result });
  }),

  getAnomalyHistory: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await aiService.getAnomalyHistory({
      offset: pagination.offset,
      limit: pagination.limit,
      severity: req.query.severity as string | undefined,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  predictQuality: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.predictQuality(req.body);
    res.json({ success: true, data: result });
  }),

  chat: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.chat(req.body);
    res.json({ success: true, data: result });
  }),

  getCircuitStatus: asyncHandler(async (_req: Request, res: Response) => {
    const status = aiService.getCircuitBreakerStatus();
    res.json({ success: true, data: status });
  }),
};
