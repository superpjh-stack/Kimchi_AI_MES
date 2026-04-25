import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  ReceivingOrder,
  ReceivingStatus,
  IncomingInspection,
} from '@/types';

interface ReceivingListParams {
  page?: number;
  limit?: number;
  status?: ReceivingStatus | '';
  startDate?: string;
  endDate?: string;
  search?: string;
}

export function useReceivingList(params: ReceivingListParams = {}) {
  return useQuery({
    queryKey: ['receiving', 'list', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<ReceivingOrder>>>(
        '/incoming',
        { params }
      );
      return data.data;
    },
  });
}

export function useReceivingById(id: string) {
  return useQuery({
    queryKey: ['receiving', id],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<ReceivingOrder>>(`/incoming/${id}`);
      return data.data;
    },
    enabled: Boolean(id),
  });
}

interface CreateReceivingPayload {
  partnerId: string;
  scheduledDate: string;
  items: Array<{
    itemId: string;
    orderedQty: number;
  }>;
  notes?: string;
}

export function useCreateReceiving() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateReceivingPayload) => {
      const { data } = await apiClient.post<ApiResponse<ReceivingOrder>>('/incoming', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receiving', 'list'] });
      notify.success('입고 등록이 완료되었습니다.', '입고 등록');
    },
    onError: () => {
      notify.error('입고 등록에 실패했습니다.');
    },
  });
}

interface InspectionPayload {
  receivingOrderItemId: string;
  appearanceCheck: boolean;
  smellCheck: boolean;
  quantityCheck: boolean;
  phValue?: number;
  salinityValue?: number;
  temperatureValue?: number;
  notes?: string;
}

export function useSubmitInspection(receivingOrderId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: InspectionPayload) => {
      const { data } = await apiClient.post<ApiResponse<IncomingInspection>>(
        `/incoming/${receivingOrderId}/inspect`,
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receiving', receivingOrderId] });
      queryClient.invalidateQueries({ queryKey: ['receiving', 'list'] });
      notify.success('검사 결과가 등록되었습니다.', '검사 등록');
    },
  });
}

export function useAcceptReceiving() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.post<ApiResponse<ReceivingOrder>>(
        `/incoming/${id}/accept`
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receiving'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      notify.success('입고가 합격 처리되어 재고에 반영되었습니다.', '합격 처리');
    },
    onError: () => {
      notify.error('합격 처리에 실패했습니다.');
    },
  });
}

export function useRejectReceiving() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data } = await apiClient.post<ApiResponse<ReceivingOrder>>(
        `/incoming/${id}/reject`,
        { reason }
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receiving'] });
      notify.warning('입고가 불합격 처리되었습니다.', '불합격 처리');
    },
    onError: () => {
      notify.error('불합격 처리에 실패했습니다.');
    },
  });
}
