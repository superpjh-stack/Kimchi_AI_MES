import { useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import type {
  ApiResponse,
  DashboardKpi,
  ProductionTrendPoint,
  AnomalyTimelinePoint,
  InventoryComposition,
  InventorySummary,
} from '@/types';

export function useDashboardKpis() {
  return useQuery({
    queryKey: ['dashboard', 'kpis'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<DashboardKpi>>('/dashboard/kpis');
      return data.data;
    },
    refetchInterval: 60 * 1000, // Refresh every minute
  });
}

export function useProductionTrend(days: number = 7) {
  return useQuery({
    queryKey: ['dashboard', 'production-trend', days],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<ProductionTrendPoint[]>>(
        '/dashboard/production-trend',
        { params: { days } }
      );
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAnomalyStats(hours: number = 24) {
  return useQuery({
    queryKey: ['dashboard', 'anomaly-stats', hours],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<AnomalyTimelinePoint[]>>(
        '/dashboard/anomaly-stats',
        { params: { hours } }
      );
      return data.data;
    },
    refetchInterval: 30 * 1000,
  });
}

export function useInventoryStatus() {
  return useQuery({
    queryKey: ['dashboard', 'inventory-status'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<InventoryComposition[]>>(
        '/dashboard/inventory-status'
      );
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useInventorySummary() {
  return useQuery({
    queryKey: ['dashboard', 'inventory-summary'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<InventorySummary[]>>(
        '/dashboard/inventory-summary'
      );
      return data.data;
    },
    staleTime: 2 * 60 * 1000,
  });
}
