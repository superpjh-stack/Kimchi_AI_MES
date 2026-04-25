import { incomingRepository } from './incoming.repository';
import { NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';

export const incomingService = {
  async findAllReceiving(req: Request) {
    const pagination = parsePagination(req);
    return incomingRepository.findAllReceiving({
      offset: pagination.offset,
      limit: pagination.limit,
      status: req.query.status as string | undefined,
    });
  },

  async findReceivingById(id: string) {
    const receiving = await incomingRepository.findReceivingById(id);
    if (!receiving) throw new NotFoundError('입고');
    return receiving;
  },

  async createReceiving(data: Parameters<typeof incomingRepository.createReceiving>[0]) {
    return incomingRepository.createReceiving(data);
  },

  async createInspection(data: Parameters<typeof incomingRepository.createInspection>[0]) {
    return incomingRepository.createInspection(data);
  },

  async acceptReceiving(
    receivingId: string,
    items: Array<{ receivingItemId: string; itemId: string; qty: number; unit: string; expireDate?: string }>,
    userId: string
  ) {
    const receiving = await incomingRepository.findReceivingById(receivingId);
    if (!receiving) throw new NotFoundError('입고');
    return incomingRepository.acceptReceiving(receivingId, items, userId);
  },

  async rejectReceiving(receivingId: string): Promise<void> {
    const receiving = await incomingRepository.findReceivingById(receivingId);
    if (!receiving) throw new NotFoundError('입고');
    await incomingRepository.updateReceivingStatus(receivingId, 'REJECTED');
  },
};
