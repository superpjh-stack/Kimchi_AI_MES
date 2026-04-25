import { z } from 'zod';

export const adjustStockSchema = z.object({
  qty: z.number({ required_error: '수량을 입력해주세요' })
    .refine((v) => v !== 0, '수량은 0이 될 수 없습니다'),
  reason: z.string().min(1, '조정 사유를 입력해주세요').max(500),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
