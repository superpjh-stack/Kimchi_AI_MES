import { shipmentRepository } from './shipment.repository';
import { NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';

export const shipmentService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req);
    return shipmentRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      status: req.query.status as string | undefined,
    });
  },

  async findById(id: string) {
    const shipment = await shipmentRepository.findById(id);
    if (!shipment) throw new NotFoundError('출하');
    return shipment;
  },

  async createShipment(data: Parameters<typeof shipmentRepository.createShipment>[0]) {
    return shipmentRepository.createShipment(data);
  },

  async confirmShipment(id: string, userId: string) {
    return shipmentRepository.confirmShipment(id, userId);
  },

  async cancelShipment(id: string, userId: string) {
    return shipmentRepository.cancelShipment(id, userId);
  },
};
