import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜 형식은 YYYY-MM-DD 이어야 합니다');

export const dailyReportQuerySchema = z.object({
  date: dateString.optional(),
});

export const monthlyReportQuerySchema = z.object({
  year: z.coerce.number().int().min(2020).max(2099).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
});

export const kpiReportQuerySchema = z.object({
  dateFrom: dateString.optional(),
  dateTo: dateString.optional(),
}).refine(
  (d) => {
    if (d.dateFrom && d.dateTo) return d.dateTo >= d.dateFrom;
    return true;
  },
  { message: '종료일은 시작일 이후여야 합니다', path: ['dateTo'] }
);
