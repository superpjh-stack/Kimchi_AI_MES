import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type {
  ApiResponse,
  PaginatedResponse,
  User,
  UserRole,
  SystemLog,
  NotificationSetting,
} from '@/types';

interface UserListParams {
  page?: number;
  limit?: number;
  role?: UserRole | '';
  search?: string;
}

export function useUserList(params: UserListParams = {}) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<User>>>('/users', {
        params,
      });
      return data.data;
    },
  });
}

interface CreateUserPayload {
  email: string;
  name: string;
  password: string;
  role: UserRole;
  department?: string;
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateUserPayload) => {
      const { data } = await apiClient.post<ApiResponse<User>>('/users', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      notify.success('사용자가 등록되었습니다.', '사용자 등록');
    },
    onError: () => {
      notify.error('사용자 등록에 실패했습니다.');
    },
  });
}

interface UpdateUserPayload {
  id: string;
  name?: string;
  role?: UserRole;
  department?: string;
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateUserPayload) => {
      const { data } = await apiClient.put<ApiResponse<User>>(`/users/${id}`, payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      notify.success('사용자 정보가 수정되었습니다.', '사용자 수정');
    },
    onError: () => {
      notify.error('사용자 정보 수정에 실패했습니다.');
    },
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete<ApiResponse<User>>(`/users/${id}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      notify.warning('사용자가 비활성화되었습니다.', '사용자 비활성화');
    },
    onError: () => {
      notify.error('사용자 비활성화에 실패했습니다.');
    },
  });
}

interface SystemLogParams {
  page?: number;
  limit?: number;
  action?: string;
  startDate?: string;
  endDate?: string;
}

export function useSystemLogs(params: SystemLogParams = {}) {
  return useQuery({
    queryKey: ['admin', 'logs', params],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedResponse<SystemLog>>>(
        '/admin/logs',
        { params }
      );
      return data.data;
    },
  });
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: ['admin', 'notification-settings'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<NotificationSetting[]>>(
        '/admin/notification-settings'
      );
      return data.data;
    },
  });
}

interface UpdateNotificationSettingPayload {
  id: string;
  eventType?: string;
  threshold?: number;
  recipients?: string[];
  isActive?: boolean;
}

export function useUpdateNotificationSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateNotificationSettingPayload) => {
      const { data } = await apiClient.put<ApiResponse<NotificationSetting>>(
        `/admin/notification-settings/${id}`,
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'notification-settings'] });
      notify.success('알림 설정이 저장되었습니다.', '알림 설정');
    },
    onError: () => {
      notify.error('알림 설정 저장에 실패했습니다.');
    },
  });
}
