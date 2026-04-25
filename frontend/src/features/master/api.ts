import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  Item,
  ItemType,
  ItemUnit,
  Partner,
  PartnerType,
  ProcessCode,
  UnitMaster,
} from '@/types';

interface ItemListParams {
  page?: number;
  limit?: number;
  type?: ItemType | '';
  search?: string;
  isActive?: boolean;
}

export function useItemList(params: ItemListParams = {}) {
  return useQuery({
    queryKey: ['master', 'items', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Item>>>(
        '/master/items',
        { params }
      );
      return data.data;
    },
  });
}

interface CreateItemPayload {
  code: string;
  name: string;
  nameKo: string;
  type: ItemType;
  unit: ItemUnit;
  standardPrice: number;
  minStock: number;
  maxStock: number;
  shelfLifeDays: number;
  isActive?: boolean;
}

export function useCreateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateItemPayload) => {
      const { data } = await apiClient.post<ApiResponse<Item>>('/master/items', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master', 'items'] });
      notify.success('품목이 등록되었습니다.', '품목 등록');
    },
    onError: () => {
      notify.error('품목 등록에 실패했습니다.');
    },
  });
}

interface UpdateItemPayload {
  id: string;
  code?: string;
  name?: string;
  nameKo?: string;
  type?: ItemType;
  unit?: ItemUnit;
  standardPrice?: number;
  minStock?: number;
  maxStock?: number;
  shelfLifeDays?: number;
  isActive?: boolean;
}

export function useUpdateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateItemPayload) => {
      const { data } = await apiClient.put<ApiResponse<Item>>(`/master/items/${id}`, payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master', 'items'] });
      notify.success('품목이 수정되었습니다.', '품목 수정');
    },
    onError: () => {
      notify.error('품목 수정에 실패했습니다.');
    },
  });
}

interface PartnerListParams {
  page?: number;
  limit?: number;
  type?: PartnerType | '';
  search?: string;
}

export function usePartnerList(params: PartnerListParams = {}) {
  return useQuery({
    queryKey: ['master', 'partners', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<Partner>>>(
        '/master/partners',
        { params }
      );
      return data.data;
    },
  });
}

interface CreatePartnerPayload {
  code: string;
  name: string;
  type: PartnerType;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive?: boolean;
}

export function useCreatePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreatePartnerPayload) => {
      const { data } = await apiClient.post<ApiResponse<Partner>>('/master/partners', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master', 'partners'] });
      notify.success('거래처가 등록되었습니다.', '거래처 등록');
    },
    onError: () => {
      notify.error('거래처 등록에 실패했습니다.');
    },
  });
}

interface UpdatePartnerPayload {
  id: string;
  code?: string;
  name?: string;
  type?: PartnerType;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive?: boolean;
}

export function useUpdatePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdatePartnerPayload) => {
      const { data } = await apiClient.put<ApiResponse<Partner>>(
        `/master/partners/${id}`,
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master', 'partners'] });
      notify.success('거래처가 수정되었습니다.', '거래처 수정');
    },
    onError: () => {
      notify.error('거래처 수정에 실패했습니다.');
    },
  });
}

interface ProcessCodeListParams {
  page?: number;
  limit?: number;
  search?: string;
}

export function useProcessCodeList(params: ProcessCodeListParams = {}) {
  return useQuery({
    queryKey: ['master', 'process-codes', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<ProcessCode>>>(
        '/master/process-codes',
        { params }
      );
      return data.data;
    },
  });
}

export function useUnitList() {
  return useQuery({
    queryKey: ['master', 'units'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<UnitMaster[]>>('/master/units');
      return data.data;
    },
  });
}
