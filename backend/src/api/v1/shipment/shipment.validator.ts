import { z } from 'zod';

export const createShipmentSchema = z.object({
  customerId: z.string().uuid('올바른 납품처 ID 형식이 아닙니다'),
  shipmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식은 YYYY-MM-DD 이어야 합니다'),
  notes: z.string().optional(),
  items: z.array(
    z.object({
      inventoryLotNo: z.string().min(1, 'LOT 번호를 입력해주세요'),
      qty: z.number().positive('출하 수량은 0보다 커야 합니다'),
      unit: z.string().min(1, '단위를 입력해주세요'),
      unitPrice: z.number().nonnegative().optional(),
    })
  ).min(1, '최소 한 개의 출하 품목이 필요합니다'),
});

export type CreateShipmentInput = z.infer<typeof createShipmentSchema>;
