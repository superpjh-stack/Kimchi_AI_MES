import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { parsePagination, buildPaginatedResponse } from '../../../utils/pagination';
import { alertsRepository } from './alerts.repository';
import { NotFoundError } from '../../../utils/AppError';

export const alertsController = {
  findAll: asyncHandler(async (req: Request, res: Response) => {
    const pagination = parsePagination(req);
    const acknowledgedParam = req.query.acknowledged;
    const acknowledged =
      acknowledgedParam === 'true' ? true :
      acknowledgedParam === 'false' ? false : undefined;

    const { data, total } = await alertsRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      severity: req.query.severity as string | undefined,
      acknowledged,
    });
    res.json(buildPaginatedResponse(data, total, pagination.page, pagination.limit));
  }),

  findById: asyncHandler(async (req: Request, res: Response) => {
    const alert = await alertsRepository.findById(req.params.id);
    if (!alert) throw new NotFoundError('알림');
    res.json({ success: true, data: alert });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const alert = await alertsRepository.create(req.body);
    res.status(201).json({ success: true, data: alert });
  }),

  acknowledge: asyncHandler(async (req: Request, res: Response) => {
    const alert = await alertsRepository.acknowledge(req.params.id, req.user!.id);
    if (!alert) throw new NotFoundError('알림');
    res.json({ success: true, data: alert });
  }),
};
