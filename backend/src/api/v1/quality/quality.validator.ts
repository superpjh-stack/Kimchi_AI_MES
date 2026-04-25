import { z } from 'zod';

export const createQualityInspectionSchema = z.object({
  lotNo: z.string().min(1, 'LOT 번호를 입력해주세요'),
  inspectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식은 YYYY-MM-DD 이어야 합니다'),
  // HACCP CCP 기준값
  phValue: z.number().min(0).max(14).optional(),           // CCP-2: 정상 4.0~5.5
  salinity: z.number().min(0).max(100).optional(),         // CCP-1: 정상 1.5~3.0%
  temperature: z.number().min(-50).max(100).optional(),    // CCP-3: 정상 0~5°C
  coliformCount: z.number().nonnegative().optional(),      // CCP-4: 정상 0~10 CFU/g
  haccp_items: z.record(z.unknown()).optional(),
  result: z.enum(['PASS', 'FAIL', 'CONDITIONAL'], {
    errorMap: () => ({ message: 'PASS | FAIL | CONDITIONAL 중 하나를 선택해주세요' }),
  }),
  notes: z.string().optional(),
});

export type CreateQualityInspectionInput = z.infer<typeof createQualityInspectionSchema>;
