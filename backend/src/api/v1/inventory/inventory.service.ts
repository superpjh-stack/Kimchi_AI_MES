import { inventoryRepository } from './inventory.repository';
import { NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';

export const inventoryService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req);
    return inventoryRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      itemType: req.query.itemType as string | undefined,
      lowStock: req.query.lowStock === 'true',
    });
  },

  async findById(id: string) {
    const inventory = await inventoryRepository.findById(id);
    if (!inventory) throw new NotFoundError('재고');
    return inventory;
  },

  async findLotsByItemId(itemId: string) {
    return inventoryRepository.findLotsByItemId(itemId);
  },

  async adjustStock(
    inventoryId: string,
    qty: number,
    reason: string,
    userId: string
  ) {
    return inventoryRepository.adjustStock(inventoryId, qty, reason, userId);
  },
};
