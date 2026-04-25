import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  QualityInspection,
  HaccpCcp,
  InspectionType,
  QualityResult,
} from '@/types';

interface QualityListParams {
  page?: number;
  limit?: number;
  inspectionType?: InspectionType | '';
  result?: QualityResult | '';
  startDate?: string;
  endDate?: string;
  lotNumber?: string;
}

export function useQualityList(params: QualityListParams = {}) {
  return useQuery({
    queryKey: ['quality', 'list', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<QualityInspection>>>(
        '/quality',
        { params }
      );
      return data.data;
    },
  });
}

export function useQualityById(id: string) {
  return useQuery({
    queryKey: ['quality', id],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<QualityInspection>>(`/quality/${id}`);
      return data.data;
    },
    enabled: Boolean(id),
  });
}

interface CreateInspectionPayload {
  lotNumber: string;
  productionResultId?: string;
  inspectionType: InspectionType;
  phValue?: number;
  salinityValue?: number;
  temperatureValue?: number;
  colorScore?: number;
  tasteScore?: number;
  textureScore?: number;
  microbiologyResult?: string;
  notes?: string;
}

export function useCreateInspection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateInspectionPayload) => {
      const { data } = await apiClient.post<ApiResponse<QualityInspection>>(
        '/quality',
        payload
      );
      return data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['quality', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      const resultLabel = data.overallResult === 'PASS' ? '합격' : data.overallResult === 'FAIL' ? '불합격' : '조건부';
      notify.success(`품질 검사 결과: ${resultLabel}`, '검사 등록 완료');
    },
    onError: () => {
      notify.error('품질 검사 등록에 실패했습니다.');
    },
  });
}

export function useHaccpSummary() {
  return useQuery({
    queryKey: ['quality', 'haccp'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<HaccpCcp[]>>('/quality/haccp/summary');
      return data.data;
    },
    refetchInterval: 5 * 60 * 1000,
  });
}

export function useQualityStats() {
  return useQuery({
    queryKey: ['quality', 'stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<{
          totalInspected: number;
          passCount: number;
          failCount: number;
          passRate: number;
          avgPhValue: number;
          avgSalinity: number;
        }>
      >('/quality/stats');
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
