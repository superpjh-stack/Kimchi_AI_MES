import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  AnomalyLog,
  AnomalySeverity,
  AnomalyStatus,
  QualityPrediction,
  ChatMessage,
  AiAgentLog,
} from '@/types';

interface AnomalyListParams {
  page?: number;
  limit?: number;
  severity?: AnomalySeverity | '';
  status?: AnomalyStatus | '';
  startDate?: string;
  endDate?: string;
}

export function useAnomalyList(params: AnomalyListParams = {}) {
  return useQuery({
    queryKey: ['ai', 'anomalies', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AnomalyLog>>>(
        '/ai/anomalies',
        { params }
      );
      return data.data;
    },
  });
}

export function useAnomalyStats() {
  return useQuery({
    queryKey: ['ai', 'anomalies', 'stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<{
          total: number;
          open: number;
          acknowledged: number;
          resolved: number;
          criticalCount: number;
          bySeverity: Record<string, number>;
        }>
      >('/ai/anomalies/stats');
      return data.data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useAcknowledgeAnomaly() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.post<ApiResponse<AnomalyLog>>(
        `/ai/anomalies/${id}/acknowledge`
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'anomalies'] });
      notify.success('이상 징후가 확인 처리되었습니다.', '이상 확인');
    },
    onError: () => {
      notify.error('이상 확인 처리에 실패했습니다.');
    },
  });
}

interface QualityPredictionListParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}

export function useQualityPredictions(params: QualityPredictionListParams = {}) {
  return useQuery({
    queryKey: ['ai', 'quality-predictions', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<QualityPrediction>>>(
        '/ai/quality-predictions',
        { params }
      );
      return data.data;
    },
  });
}

export function useProductionOptimizations() {
  return useQuery({
    queryKey: ['ai', 'production-optimizations'],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<
          Array<{
            id: string;
            title: string;
            description: string;
            impact: string;
            confidence: number;
            createdAt: string;
          }>
        >
      >('/ai/production-optimizations');
      return data.data;
    },
  });
}

interface ChatListParams {
  page?: number;
  limit?: number;
}

export function useChatMessages(params: ChatListParams = {}) {
  return useQuery({
    queryKey: ['ai', 'chat', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<ChatMessage>>>(
        '/ai/chat',
        { params }
      );
      return data.data;
    },
  });
}

interface SendChatMessagePayload {
  content: string;
  context?: string;
}

export function useSendChatMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SendChatMessagePayload) => {
      const { data } = await apiClient.post<ApiResponse<ChatMessage>>('/ai/chat', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'chat'] });
    },
    onError: () => {
      notify.error('메시지 전송에 실패했습니다.');
    },
  });
}

interface AiAgentLogParams {
  page?: number;
  limit?: number;
  agentType?: 'anomaly' | 'quality' | 'production' | 'chat';
}

export function useAiAgentLogs(params: AiAgentLogParams = {}) {
  return useQuery({
    queryKey: ['ai', 'logs', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AiAgentLog>>>(
        '/ai/logs',
        { params }
      );
      return data.data;
    },
  });
}
