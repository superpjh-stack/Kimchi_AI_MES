import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { inventoryService } from './inventory.service';

export const inventoryController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await inventoryService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const inventory = await inventoryService.findById(req.params.id);
    res.json({ success: true, data: inventory });
  }),

  findLots: asyncHandler(async (req: Request, res: Response) => {
    const lots = await inventoryService.findLotsByItemId(req.params.itemId);
    res.json({ success: true, data: lots });
  }),

  adjustStock: asyncHandler(async (req: Request, res: Response) => {
    const { qty, reason } = req.body as { qty: number; reason: string };
    const result = await inventoryService.adjustStock(
      req.params.id,
      qty,
      reason,
      req.user!.id
    );
    res.json({ success: true, data: result });
  }),
};
