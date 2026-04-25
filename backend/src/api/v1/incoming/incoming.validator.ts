import { z } from 'zod';

export const createReceivingSchema = z.object({
  partnerID: z.string().uuid('올바른 거래처 ID 형식이 아닙니다'),
  receivingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식은 YYYY-MM-DD 이어야 합니다'),
  notes: z.string().optional(),
  items: z.array(
    z.object({
      itemId: z.string().uuid('올바른 품목 ID 형식이 아닙니다'),
      orderedQty: z.number().positive('발주 수량은 0보다 커야 합니다'),
      receivedQty: z.number().nonnegative('입고 수량은 0 이상이어야 합니다'),
      unit: z.string().min(1, '단위를 입력해주세요'),
      unitPrice: z.number().nonnegative().optional(),
      expireDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      notes: z.string().optional(),
    })
  ).min(1, '최소 한 개의 품목이 필요합니다'),
});

export const createInspectionSchema = z.object({
  receivingItemId: z.string().uuid('올바른 입고 품목 ID 형식이 아닙니다'),
  inspectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식은 YYYY-MM-DD 이어야 합니다'),
  sampleSize: z.number().int().positive('샘플 수량은 1 이상이어야 합니다'),
  defectCount: z.number().int().nonnegative('불량 수량은 0 이상이어야 합니다'),
  phValue: z.number().min(0).max(14).optional(),
  salinity: z.number().min(0).max(100).optional(),
  temperature: z.number().min(-50).max(100).optional(),
  humidity: z.number().min(0).max(100).optional(),
  result: z.enum(['PASS', 'FAIL', 'CONDITIONAL'], {
    errorMap: () => ({ message: 'PASS | FAIL | CONDITIONAL 중 하나를 선택해주세요' }),
  }),
  notes: z.string().optional(),
});

// itemId는 클라이언트에서 받지 않음 — 서버에서 receiving_items로부터 조회 (privilege escalation 방지)
export const acceptReceivingSchema = z.object({
  memo: z.string().optional(),
});

export type CreateReceivingInput = z.infer<typeof createReceivingSchema>;
export type CreateInspectionInput = z.infer<typeof createInspectionSchema>;
export type AcceptReceivingInput = z.infer<typeof acceptReceivingSchema>;
