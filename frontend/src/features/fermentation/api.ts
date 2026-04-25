import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  FermentationLot,
  FermentationSensorReading,
  FermentationScheduleItem,
} from '@/types';

interface FermentationListParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export function useFermentationLotList(params: FermentationListParams = {}) {
  return useQuery({
    queryKey: ['fermentation', 'lots', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<FermentationLot>>>(
        '/fermentation/lots',
        { params }
      );
      return data.data;
    },
  });
}

export function useFermentationLotById(id: string) {
  return useQuery({
    queryKey: ['fermentation', 'lots', id],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<FermentationLot>>(
        `/fermentation/lots/${id}`
      );
      return data.data;
    },
    enabled: Boolean(id),
  });
}

export function useFermentationSensorData(lotId: string, sensorType?: string) {
  return useQuery({
    queryKey: ['fermentation', 'sensor', lotId, sensorType],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<FermentationSensorReading[]>>(
        `/fermentation/lots/${lotId}/sensor-data`,
        { params: { sensorType } }
      );
      return data.data;
    },
    enabled: Boolean(lotId),
    refetchInterval: 30000,
  });
}

export function useFermentationSchedule(params: { startDate?: string; endDate?: string } = {}) {
  return useQuery({
    queryKey: ['fermentation', 'schedule', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<FermentationScheduleItem[]>>(
        '/fermentation/schedule',
        { params }
      );
      return data.data;
    },
  });
}

interface CreateFermentationLotPayload {
  itemId: string;
  startDate: string;
  expectedEndDate: string;
  batchSizeKg: number;
  notes?: string;
}

export function useCreateFermentationLot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateFermentationLotPayload) => {
      const { data } = await apiClient.post<ApiResponse<FermentationLot>>(
        '/fermentation/lots',
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fermentation'] });
      notify.success('발효 LOT이 등록되었습니다.', '발효 등록');
    },
    onError: () => {
      notify.error('발효 LOT 등록에 실패했습니다.');
    },
  });
}
