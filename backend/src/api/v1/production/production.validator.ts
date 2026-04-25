import { z } from 'zod';

export const createPlanSchema = z.object({
  itemId: z.string().min(1, '품목 ID는 필수입니다'),
  planDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식은 YYYY-MM-DD 이어야 합니다'),
  plannedQty: z.number().positive('계획 수량은 0보다 커야 합니다'),
  unit: z.string().default('kg'),
  equipmentId: z.string().optional(),
  memo: z.string().optional(),
});

// plan_status_enum: DRAFT | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED
export const updatePlanStatusSchema = z.object({
  status: z.enum(['DRAFT', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], {
    errorMap: () => ({ message: 'DRAFT | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED 중 하나를 선택해주세요' }),
  }),
});

export const createResultSchema = z.object({
  actualQty: z.number().nonnegative('생산 수량은 0 이상이어야 합니다'),
  defectQty: z.number().nonnegative('불량 수량은 0 이상이어야 합니다'),
  startDt: z.string().datetime({ message: '올바른 시작 시간 형식이 아닙니다 (ISO 8601)' }),
  endDt: z.string().datetime({ message: '올바른 종료 시간 형식이 아닙니다 (ISO 8601)' }),
  unit: z.string().default('kg'),
  processParams: z.record(z.unknown()).optional(),
  memo: z.string().optional(),
}).refine(
  (d) => new Date(d.endDt) > new Date(d.startDt),
  { message: '종료 시간은 시작 시간 이후여야 합니다', path: ['endDt'] }
).refine(
  (d) => d.defectQty <= d.actualQty,
  { message: '불량 수량은 생산 수량을 초과할 수 없습니다', path: ['defectQty'] }
);

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanStatusInput = z.infer<typeof updatePlanStatusSchema>;
export type CreateResultInput = z.infer<typeof createResultSchema>;
