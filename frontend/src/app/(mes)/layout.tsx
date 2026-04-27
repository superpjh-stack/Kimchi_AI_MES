'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/useAuthStore';
import { MainLayout } from '@/components/layout/main-layout';
import apiClient from '@/lib/api-client';
import type { ApiResponse } from '@/types';

export default function MesLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, accessToken, setToken, logout } = useAuthStore();
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // If the user was previously authenticated but accessToken is gone from memory
    // (e.g., page refresh), restore it via the httpOnly refreshToken cookie.
    if (!isAuthenticated) {
      setInitializing(false);
      router.replace('/login');
      return;
    }

    if (accessToken) {
      setInitializing(false);
      return;
    }

    // accessToken is null but isAuthenticated is true — attempt silent refresh
    apiClient
      .post<ApiResponse<{ accessToken: string }>>('/auth/refresh', {})
      .then(({ data }) => {
        setToken(data.data.accessToken);
      })
      .catch(() => {
        logout();
        router.replace('/login');
      })
      .finally(() => {
        setInitializing(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-gray-200 border-t-brand animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <MainLayout>{children}</MainLayout>;
}
