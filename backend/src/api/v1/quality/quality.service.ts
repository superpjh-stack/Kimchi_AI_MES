import { qualityRepository } from './quality.repository';
import { NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';

export const qualityService = {
  async findAll(req: Request) {
    const pagination = parsePagination(req);
    return qualityRepository.findAll({
      offset: pagination.offset,
      limit: pagination.limit,
      resultType: req.query.resultType as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    });
  },

  async findById(id: string) {
    const inspection = await qualityRepository.findById(id);
    if (!inspection) throw new NotFoundError('품질검사');
    return inspection;
  },

  async createInspection(data: Parameters<typeof qualityRepository.createInspection>[0]) {
    return qualityRepository.createInspection(data);
  },

  async getHaccpSummary(dateFrom: string, dateTo: string) {
    return qualityRepository.getHaccpSummary(dateFrom, dateTo);
  },

  async getCcpFailureRate(period: string) {
    return qualityRepository.getCcpFailureRate(period);
  },
};
