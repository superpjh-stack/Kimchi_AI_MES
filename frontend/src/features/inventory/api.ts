import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  Inventory,
  InventorySummary,
  StockAdjustment,
  ItemType,
} from '@/types';

interface InventoryListParams {
  page?: number;
  limit?: number;
  itemType?: ItemType | '';
  lowStockOnly?: boolean;
  search?: string;
}

export function useInventoryList(params: InventoryListParams = {}) {
  return useQuery({
    queryKey: ['inventory', 'list', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<InventorySummary>>>(
        '/inventory',
        { params }
      );
      return data.data;
    },
  });
}

export function useInventoryById(id: string) {
  return useQuery({
    queryKey: ['inventory', id],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<Inventory>>(`/inventory/${id}`);
      return data.data;
    },
    enabled: Boolean(id),
  });
}

export function useInventoryByItem(itemId: string) {
  return useQuery({
    queryKey: ['inventory', 'by-item', itemId],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<Inventory[]>>(
        `/inventory/by-item/${itemId}`
      );
      return data.data;
    },
    enabled: Boolean(itemId),
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: StockAdjustment) => {
      const { data } = await apiClient.post<ApiResponse<Inventory>>(
        '/inventory/adjust',
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify.success('재고가 조정되었습니다.', '재고 조정');
    },
    onError: () => {
      notify.error('재고 조정에 실패했습니다.');
    },
  });
}

export function useInventoryStats() {
  return useQuery({
    queryKey: ['inventory', 'stats'],
    queryFn: async () => {
      const { data } = await apiClient.get<
        ApiResponse<{
          totalTypes: number;
          pendingInbound: number;
          lowStockCount: number;
          totalValue: number;
        }>
      >('/inventory/stats');
      return data.data;
    },
    staleTime: 2 * 60 * 1000,
  });
}
