import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  Shipment,
  ShipmentStatus,
} from '@/types';

interface ShipmentListParams {
  page?: number;
  limit?: number;
  status?: ShipmentStatus | '';
  startDate?: string;
  endDate?: string;
  search?: string;
}

export function useShipmentList(params: ShipmentListParams = {}) {
  return useQuery({
    queryKey: ['shipment', 'list', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Shipment>>>(
        '/shipment',
        { params }
      );
      return data.data;
    },
  });
}

export function useShipmentById(id: string) {
  return useQuery({
    queryKey: ['shipment', id],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<Shipment>>(`/shipment/${id}`);
      return data.data;
    },
    enabled: Boolean(id),
  });
}

interface CreateShipmentPayload {
  partnerId: string;
  scheduledDate: string;
  items: Array<{
    itemId: string;
    orderedQty: number;
    unitPrice: number;
  }>;
  notes?: string;
}

export function useCreateShipment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateShipmentPayload) => {
      const { data } = await apiClient.post<ApiResponse<Shipment>>('/shipment', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipment', 'list'] });
      notify.success('출하가 등록되었습니다.', '출하 등록');
    },
    onError: () => {
      notify.error('출하 등록에 실패했습니다.');
    },
  });
}

export function useConfirmShipment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.post<ApiResponse<Shipment>>(
        `/shipment/${id}/confirm`
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipment'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify.success('출하가 확정되었습니다. FIFO 기준으로 재고가 차감되었습니다.', '출하 확정');
    },
    onError: () => {
      notify.error('출하 확정에 실패했습니다. 재고를 확인해주세요.');
    },
  });
}

export function useCancelShipment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data } = await apiClient.post<ApiResponse<Shipment>>(
        `/shipment/${id}/cancel`,
        { reason }
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipment'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      notify.warning('출하가 취소되었습니다.', '출하 취소');
    },
    onError: () => {
      notify.error('출하 취소에 실패했습니다.');
    },
  });
}
