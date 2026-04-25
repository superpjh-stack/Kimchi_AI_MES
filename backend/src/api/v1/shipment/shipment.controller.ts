import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { shipmentService } from './shipment.service';

export const shipmentController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await shipmentService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const shipment = await shipmentService.findById(req.params.id);
    res.json({ success: true, data: shipment });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const shipment = await shipmentService.createShipment({
      ...req.body,
      createdBy: req.user!.id,
    });
    res.status(201).json({ success: true, data: shipment });
  }),

  confirm: asyncHandler(async (req: Request, res: Response) => {
    const result = await shipmentService.confirmShipment(req.params.id, req.user!.id);
    res.json({ success: true, data: result });
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    const result = await shipmentService.cancelShipment(req.params.id, req.user!.id);
    res.json({ success: true, data: result });
  }),
};
