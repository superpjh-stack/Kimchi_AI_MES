import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { aiService } from './ai.service';

export const aiController = {
  detectAnomaly: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.detectAnomaly(req.body);
    res.json({ success: true, data: result });
  }),

  getAnomalyList: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await aiService.getAnomalyList({
      offset: pagination.offset,
      limit: pagination.limit,
      severity: req.query.severity as string | undefined,
      status: req.query.status as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  getRecentAnomalies: asyncHandler(async (req: Request, res: Response) => {
    const limit = parseInt(String(req.query.limit ?? '10'), 10);
    const data = await aiService.getRecentAnomalies(limit);
    res.json({ success: true, data });
  }),

  getAnomalyStats: asyncHandler(async (_req: Request, res: Response) => {
    const data = await aiService.getAnomalyStats();
    res.json({ success: true, data });
  }),

  // Legacy endpoint kept for compat
  getAnomalyHistory: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await aiService.getAnomalyList({
      offset: pagination.offset,
      limit: pagination.limit,
      severity: req.query.severity as string | undefined,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  acknowledgeAnomaly: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as Request & { user?: { userId: string } }).user?.userId ?? '0';
    const data = await aiService.acknowledgeAnomaly(req.params.id, userId);
    res.json({ success: true, data });
  }),

  resolveAnomaly: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as Request & { user?: { userId: string } }).user?.userId ?? '0';
    const { resolution } = req.body as { resolution: string };
    const data = await aiService.resolveAnomaly(req.params.id, userId, resolution ?? '');
    res.json({ success: true, data });
  }),

  predictQuality: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.predictQuality(req.body);
    res.json({ success: true, data: result });
  }),

  getQualityPredictions: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await aiService.getQualityPredictions({
      offset: pagination.offset,
      limit: pagination.limit,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  getProductionOptimizations: asyncHandler(async (_req: Request, res: Response) => {
    const data = await aiService.getProductionOptimizations();
    res.json({ success: true, data });
  }),

  chat: asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as Request & { user?: { userId: string } }).user?.userId ?? '0';
    const result = await aiService.chat(req.body);
    // Save to DB asynchronously
    aiService.saveChatMessage(userId, 'user', req.body.message).catch(() => undefined);
    aiService.saveChatMessage(userId, 'assistant', result.reply).catch(() => undefined);
    res.json({ success: true, data: result });
  }),

  getChatMessages: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const userId = (req as Request & { user?: { userId: string } }).user?.userId;
    const { data, total } = await aiService.getChatMessages({
      offset: pagination.offset,
      limit: pagination.limit,
      userId,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  getAgentLogs: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await aiService.getAgentLogs({
      offset: pagination.offset,
      limit: pagination.limit,
      agentType: req.query.agentType as string | undefined,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  getCircuitStatus: asyncHandler(async (_req: Request, res: Response) => {
    const status = aiService.getCircuitBreakerStatus();
    res.json({ success: true, data: status });
  }),
};
