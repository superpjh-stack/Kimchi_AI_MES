import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { productionService } from './production.service';
import { wsEvents } from '../../../services/websocket';

export const productionController = {
  findAllPlans: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await productionService.findAllPlans(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findPlanById: asyncHandler(async (req: Request, res: Response) => {
    const plan = await productionService.findPlanById(req.params.id);
    res.json({ success: true, data: plan });
  }),

  createPlan: asyncHandler(async (req: Request, res: Response) => {
    const plan = await productionService.createPlan({
      ...req.body,
      createdBy: req.user!.id,
    });
    res.status(201).json({ success: true, data: plan });
  }),

  updatePlanStatus: asyncHandler(async (req: Request, res: Response) => {
    const { status } = req.body as { status: string };
    await productionService.updatePlanStatus(req.params.id, status);
    const plan = await productionService.findPlanById(req.params.id);
    wsEvents.productionUpdate({ type: 'status_change', data: plan });
    res.json({ success: true, data: plan });
  }),

  createResult: asyncHandler(async (req: Request, res: Response) => {
    const result = await productionService.createResult(req.params.planId, {
      ...req.body,
      operatorId: req.user!.id,
    });
    wsEvents.productionUpdate({ type: 'result_created', data: result });
    res.status(201).json({ success: true, data: result });
  }),

  findResultById: asyncHandler(async (req: Request, res: Response) => {
    const result = await productionService.findResultById(req.params.id);
    res.json({ success: true, data: result });
  }),

  getTraceability: asyncHandler(async (req: Request, res: Response) => {
    const trace = await productionService.getTraceability(req.params.resultId);
    res.json({ success: true, data: trace });
  }),
};
