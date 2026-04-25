import { z } from 'zod';

export const createAlertSchema = z.object({
  equipmentId: z.string().uuid('올바른 설비 ID 형식이 아닙니다'),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], {
    errorMap: () => ({ message: 'LOW | MEDIUM | HIGH | CRITICAL 중 하나를 선택해주세요' }),
  }),
  sensorType: z.string().min(1, '센서 유형을 입력해주세요').max(50),
  measuredValue: z.number({ required_error: '측정값을 입력해주세요' }),
  thresholdValue: z.number().optional(),
  description: z.string().max(500).optional(),
});

export type CreateAlertInput = z.infer<typeof createAlertSchema>;
