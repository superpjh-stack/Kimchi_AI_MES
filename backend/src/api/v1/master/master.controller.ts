import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { itemsService, partnersService, equipmentService, bomService } from './master.service';

// ─── Items ────────────────────────────────────────────────────────────────────

export const itemsController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await itemsService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const item = await itemsService.findById(req.params.id);
    res.json({ success: true, data: item });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const item = await itemsService.create(req.body);
    res.status(201).json({ success: true, data: item });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const item = await itemsService.update(req.params.id, req.body);
    res.json({ success: true, data: item });
  }),

  delete: asyncHandler(async (req: Request, res: Response) => {
    await itemsService.delete(req.params.id);
    res.json({ success: true, data: { message: '품목이 삭제되었습니다' } });
  }),
};

// ─── Partners ─────────────────────────────────────────────────────────────────

export const partnersController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await partnersService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const partner = await partnersService.findById(req.params.id);
    res.json({ success: true, data: partner });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const partner = await partnersService.create(req.body);
    res.status(201).json({ success: true, data: partner });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const partner = await partnersService.update(req.params.id, req.body);
    res.json({ success: true, data: partner });
  }),
};

// ─── Equipment ────────────────────────────────────────────────────────────────

export const equipmentController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const { data, total } = await equipmentService.findAll(req);
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const equip = await equipmentService.findById(req.params.id);
    res.json({ success: true, data: equip });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const equip = await equipmentService.create(req.body);
    res.status(201).json({ success: true, data: equip });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const equip = await equipmentService.update(req.params.id, req.body);
    res.json({ success: true, data: equip });
  }),
};

// ─── BOM ──────────────────────────────────────────────────────────────────────

export const bomController = {
  findByProduct: asyncHandler(async (req: Request, res: Response) => {
    const bom = await bomService.findByProduct(req.params.productId);
    res.json({ success: true, data: bom });
  }),

  upsert: asyncHandler(async (req: Request, res: Response) => {
    const bom = await bomService.upsert(req.params.productId, req.body);
    res.json({ success: true, data: bom });
  }),
};
