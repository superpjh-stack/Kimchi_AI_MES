import { useMutation, useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { useAuthStore } from '@/stores/useAuthStore';
import { notify } from '@/stores/useNotificationStore';
import type { User, ApiResponse } from '@/types';

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  user: User;
  accessToken: string;
}

export function useLogin() {
  const { login } = useAuthStore();

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const { data } = await apiClient.post<ApiResponse<LoginResponse>>(
        '/auth/login',
        payload
      );
      return data.data;
    },
    onSuccess: (data) => {
      login(data.user, data.accessToken);
      notify.success(`${data.user.name}님, 환영합니다!`, '로그인 성공');
    },
    onError: () => {
      // Error is handled in the component
    },
  });
}

export function useLogout() {
  const { logout } = useAuthStore();

  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout');
    },
    onSuccess: () => {
      logout();
      notify.info('로그아웃 되었습니다.');
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    },
    onError: () => {
      // Force logout even on error
      logout();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    },
  });
}

export function useMe() {
  const { isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<User>>('/auth/me');
      return data.data;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}
