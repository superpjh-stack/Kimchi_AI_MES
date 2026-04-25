import { productionRepository } from './production.repository';
import { NotFoundError } from '../../../utils/AppError';
import { parsePagination } from '../../../utils/pagination';
import { Request } from 'express';

export const productionService = {
  async findAllPlans(req: Request) {
    const pagination = parsePagination(req);
    return productionRepository.findAllPlans({
      offset: pagination.offset,
      limit: pagination.limit,
      status: req.query.status as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    });
  },

  async findPlanById(id: string) {
    const plan = await productionRepository.findPlanById(id);
    if (!plan) throw new NotFoundError('생산계획');
    return plan;
  },

  async createPlan(data: Parameters<typeof productionRepository.createPlan>[0]) {
    return productionRepository.createPlan(data);
  },

  async updatePlanStatus(id: string, status: string): Promise<void> {
    const plan = await productionRepository.findPlanById(id);
    if (!plan) throw new NotFoundError('생산계획');
    await productionRepository.updatePlanStatus(id, status);
  },

  async createResult(planId: string, data: Parameters<typeof productionRepository.createResult>[1]) {
    const plan = await productionRepository.findPlanById(planId);
    if (!plan) throw new NotFoundError('생산계획');
    return productionRepository.createResult(planId, data);
  },

  async findResultById(id: string) {
    const result = await productionRepository.findResultById(id);
    if (!result) throw new NotFoundError('생산실적');
    return result;
  },

  async getTraceability(resultId: string) {
    const trace = await productionRepository.getTraceability(resultId);
    if (!trace) throw new NotFoundError('생산실적');
    return trace;
  },
};
