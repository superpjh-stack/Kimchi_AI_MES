import { z } from 'zod';

// FastAPI anomaly detect expects flat snake_case fields
export const detectAnomalySchema = z.object({
  equipmentId: z.string().uuid('올바른 설비 ID 형식이 아닙니다'),
  temperature: z.number().min(-50).max(100),
  phLevel: z.number().min(0).max(14),
  humidity: z.number().min(0).max(100),
  pressure: z.number().nonnegative(),
  saltConcentration: z.number().min(0).max(100),
  timestamp: z.string().datetime().optional(),
});

// FastAPI quality predict expects lot_number + measurement fields
export const predictQualitySchema = z.object({
  lotNo: z.string().min(1, 'LOT 번호를 입력해주세요'),
  phLevel: z.number().min(0).max(14),
  saltConcentration: z.number().min(0).max(100),
  temperature: z.number().min(-50).max(100),
  fermentationDays: z.number().int().nonnegative(),
  appearanceScore: z.number().min(0).max(10).optional(),
});

export const chatSchema = z.object({
  message: z.string().min(1, '메시지를 입력해주세요').max(2000),
  context: z.object({
    module: z.string().optional(),
    referenceId: z.string().optional(),
  }).optional(),
});

export type DetectAnomalyInput = z.infer<typeof detectAnomalySchema>;
export type PredictQualityInput = z.infer<typeof predictQualitySchema>;
export type ChatInput = z.infer<typeof chatSchema>;
