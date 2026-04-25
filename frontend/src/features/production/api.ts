import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  ProductionPlan,
  ProductionResult,
  PlanStatus,
} from '@/types';

interface PlanListParams {
  page?: number;
  limit?: number;
  status?: PlanStatus | '';
  startDate?: string;
  endDate?: string;
  search?: string;
}

export function useProductionPlans(params: PlanListParams = {}) {
  return useQuery({
    queryKey: ['production', 'plans', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<ProductionPlan>>>(
        '/production/plans',
        { params }
      );
      return data.data;
    },
  });
}

export function useProductionPlanById(id: string) {
  return useQuery({
    queryKey: ['production', 'plans', id],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<ProductionPlan>>(
        `/production/plans/${id}`
      );
      return data.data;
    },
    enabled: Boolean(id),
  });
}

interface CreatePlanPayload {
  itemId: string;
  plannedQty: number;
  plannedDate: string;
  assignedOperatorId: string;
  notes?: string;
}

export function useCreatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreatePlanPayload) => {
      const { data } = await apiClient.post<ApiResponse<ProductionPlan>>(
        '/production/plans',
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production', 'plans'] });
      notify.success('생산 계획이 등록되었습니다.', '계획 등록');
    },
    onError: () => {
      notify.error('생산 계획 등록에 실패했습니다.');
    },
  });
}

export function useUpdatePlanStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: PlanStatus }) => {
      const { data } = await apiClient.patch<ApiResponse<ProductionPlan>>(
        `/production/plans/${id}/status`,
        { status }
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production', 'plans'] });
      notify.success('생산 계획 상태가 업데이트되었습니다.');
    },
  });
}

interface ResultListParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export function useProductionResults(params: ResultListParams = {}) {
  return useQuery({
    queryKey: ['production', 'results', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<ProductionResult>>>(
        '/production/results',
        { params }
      );
      return data.data;
    },
  });
}

interface CreateResultPayload {
  productionPlanId: string;
  actualQty: number;
  goodQty: number;
  defectQty: number;
  producedAt: string;
  notes?: string;
}

export function useCreateResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateResultPayload) => {
      const { data } = await apiClient.post<ApiResponse<ProductionResult>>(
        '/production/results',
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production', 'results'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify.success('생산 실적이 등록되었습니다.', '실적 등록');
    },
    onError: () => {
      notify.error('생산 실적 등록에 실패했습니다.');
    },
  });
}
