import { z } from 'zod';

export const createItemSchema = z.object({
  itemCode: z.string().min(1, '품목 코드를 입력해주세요').max(50),
  itemName: z.string().min(1, '품목명을 입력해주세요').max(100),
  itemType: z.enum(['RAW_MATERIAL', 'SUB_MATERIAL', 'FINISHED'], {
    errorMap: () => ({ message: 'RAW_MATERIAL | SUB_MATERIAL | FINISHED 중 하나를 선택해주세요' }),
  }),
  unit: z.string().min(1, '단위를 입력해주세요').max(20),
  minStockQty: z.number().nonnegative('최소 재고량은 0 이상이어야 합니다').optional(),
  standardPrice: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

export const updateItemSchema = createItemSchema.partial();

export const createPartnerSchema = z.object({
  partnerCode: z.string().min(1, '거래처 코드를 입력해주세요').max(50),
  partnerName: z.string().min(1, '거래처명을 입력해주세요').max(100),
  partnerType: z.enum(['VENDOR', 'CUSTOMER', 'BOTH'], {
    errorMap: () => ({ message: 'VENDOR | CUSTOMER | BOTH 중 하나를 선택해주세요' }),
  }),
  bizNo: z.string().max(20).optional(),
  ceo: z.string().max(50).optional(),
  address: z.string().max(200).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email('올바른 이메일 형식이 아닙니다').optional(),
  notes: z.string().optional(),
});

export const updatePartnerSchema = createPartnerSchema.partial();

export const createEquipmentSchema = z.object({
  equipmentCode: z.string().min(1, '설비 코드를 입력해주세요').max(50),
  equipmentName: z.string().min(1, '설비명을 입력해주세요').max(100),
  equipmentType: z.enum(['SALTING', 'SEASONING', 'FERMENT', 'PACKING', 'STORAGE'], {
    errorMap: () => ({ message: 'SALTING | SEASONING | FERMENT | PACKING | STORAGE 중 하나를 선택해주세요' }),
  }),
  location: z.string().max(100).optional(),
  capacity: z.number().positive().optional(),
  capacityUnit: z.string().max(20).optional(),
  notes: z.string().optional(),
});

export const updateEquipmentSchema = createEquipmentSchema.partial();

export const upsertBomSchema = z.object({
  components: z.array(
    z.object({
      childItemId: z.string().min(1, '구성 품목 ID를 입력해주세요'),
      quantity: z.number().positive('수량은 0보다 커야 합니다'),
      unit: z.string().min(1, '단위를 입력해주세요'),
      lossRatePct: z.number().min(0).max(99.99).optional(),
    })
  ).min(1, '최소 한 개의 구성 품목이 필요합니다'),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type CreatePartnerInput = z.infer<typeof createPartnerSchema>;
export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;
export type UpsertBomInput = z.infer<typeof upsertBomSchema>;
