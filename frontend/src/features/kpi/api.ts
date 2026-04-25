import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  ProductionKpiData,
  QualityKpiData,
  KpiGoal,
  MonthlyReport,
} from '@/types';

interface KpiParams {
  period: 'daily' | 'weekly' | 'monthly';
  startDate?: string;
  endDate?: string;
}

export function useProductionKpi(params: KpiParams) {
  return useQuery({
    queryKey: ['kpi', 'production', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<ProductionKpiData[]>>(
        '/kpi/production',
        { params }
      );
      return data.data;
    },
  });
}

export function useQualityKpi(params: KpiParams) {
  return useQuery({
    queryKey: ['kpi', 'quality', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<QualityKpiData[]>>('/kpi/quality', {
        params,
      });
      return data.data;
    },
  });
}

export function useKpiGoals() {
  return useQuery({
    queryKey: ['kpi', 'goals'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<KpiGoal[]>>('/kpi/goals');
      return data.data;
    },
  });
}

interface UpdateKpiGoalPayload {
  id: string;
  metric?: string;
  metricLabel?: string;
  target?: number;
  unit?: string;
  period?: 'daily' | 'weekly' | 'monthly';
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

export function useUpdateKpiGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateKpiGoalPayload) => {
      const { data } = await apiClient.put<ApiResponse<KpiGoal>>(`/kpi/goals/${id}`, payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kpi', 'goals'] });
      notify.success('KPI 목표가 저장되었습니다.', 'KPI 목표');
    },
    onError: () => {
      notify.error('KPI 목표 저장에 실패했습니다.');
    },
  });
}

interface MonthlyKpiParams {
  year: number;
  month: number;
}

export function useMonthlyKpiSummary(params: MonthlyKpiParams) {
  return useQuery({
    queryKey: ['kpi', 'monthly', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<MonthlyReport>>('/kpi/monthly', {
        params,
      });
      return data.data;
    },
    enabled: Boolean(params.year && params.month),
  });
}
