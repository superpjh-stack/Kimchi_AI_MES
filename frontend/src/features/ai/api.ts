import { useQuery, useMutation } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import type { ApiResponse, PaginatedResponse, Anomaly, AnomalySeverity, AnomalyStatus } from '@/types';

interface AnomalyHistoryParams {
  page?: number;
  limit?: number;
  severity?: AnomalySeverity | '';
  status?: AnomalyStatus | '';
  equipmentId?: string;
  startDate?: string;
  endDate?: string;
}

export function useAnomalyHistory(params: AnomalyHistoryParams = {}) {
  return useQuery({
    queryKey: ['anomaly', 'history', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Anomaly>>>(
        '/ai/anomalies',
        { params }
      );
      return data.data;
    },
    refetchInterval: 30 * 1000,
  });
}

export function useRecentAnomalies(limit: number = 10) {
  return useQuery({
    queryKey: ['anomaly', 'recent', limit],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<Anomaly[]>>('/ai/anomalies/recent', {
        params: { limit },
      });
      return data.data;
    },
    refetchInterval: 15 * 1000,
  });
}

export function useAiServiceStatus() {
  return useQuery({
    queryKey: ['ai', 'status'],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<{
          status: 'healthy' | 'degraded' | 'circuit_open';
          circuitBreakerState: 'closed' | 'open' | 'half_open';
          lastCheck: string;
          responseTime: number;
        }>
      >('/ai/status');
      return data.data;
    },
    refetchInterval: 30 * 1000,
  });
}

interface DetectAnomalyPayload {
  equipmentId: string;
  sensorReadings: Array<{
    sensorId: string;
    value: number;
    timestamp: string;
  }>;
}

export function useDetectAnomaly() {
  return useMutation({
    mutationFn: async (payload: DetectAnomalyPayload) => {
      const { data } = await apiClient.post<
        ApiResponse<{
          isAnomaly: boolean;
          anomalyScore: number;
          severity: AnomalySeverity | null;
          details: string;
        }>
      >('/ai/detect', payload);
      return data.data;
    },
  });
}

export function useAcknowledgeAnomaly() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.post<ApiResponse<Anomaly>>(
        `/ai/anomalies/${id}/acknowledge`
      );
      return data.data;
    },
  });
}

export function useResolveAnomaly() {
  return useMutation({
    mutationFn: async ({ id, resolution }: { id: string; resolution: string }) => {
      const { data } = await apiClient.post<ApiResponse<Anomaly>>(
        `/ai/anomalies/${id}/resolve`,
        { resolution }
      );
      return data.data;
    },
  });
}
