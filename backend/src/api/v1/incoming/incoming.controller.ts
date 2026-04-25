import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { incomingService } from './incoming.service';

export const incomingController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await incomingService.findAllReceiving(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const receiving = await incomingService.findReceivingById(req.params.id);
    res.json({ success: true, data: receiving });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as {
      partnerID: string;
      receivingDate: string;
      notes?: string;
      items: Array<{
        itemId: string;
        orderedQty: number;
        receivedQty: number;
        unit: string;
        unitPrice?: number;
        expireDate?: string;
        notes?: string;
      }>;
    };
    const receiving = await incomingService.createReceiving({
      ...body,
      createdBy: req.user!.id,
    });
    res.status(201).json({ success: true, data: receiving });
  }),

  createInspection: asyncHandler(async (req: Request, res: Response) => {
    const inspection = await incomingService.createInspection({
      ...req.body,
      inspectorId: req.user!.id,
    });
    res.status(201).json({ success: true, data: inspection });
  }),

  accept: asyncHandler(async (req: Request, res: Response) => {
    const { items } = req.body as {
      items: Array<{ receivingItemId: string; itemId: string; qty: number; unit: string; expireDate?: string }>;
    };
    const result = await incomingService.acceptReceiving(req.params.id, items, req.user!.id);
    res.json({ success: true, data: result });
  }),

  reject: asyncHandler(async (req: Request, res: Response) => {
    await incomingService.rejectReceiving(req.params.id);
    res.json({ success: true, data: { message: '입고가 반려되었습니다' } });
  }),
};
