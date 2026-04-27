'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/useAuthStore';
import apiClient from '@/lib/api-client';
import type { ApiResponse } from '@/types';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, accessToken, setToken, logout } = useAuthStore();
  // Start hidden until we know whether to show login or redirect
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Case 1: already have a live token — go straight to dashboard
    if (isAuthenticated && accessToken) {
      router.replace('/dashboard');
      return;
    }

    // Case 2: localStorage says authenticated but token is gone (page reload)
    // Try silent refresh before showing the login form
    if (isAuthenticated && !accessToken) {
      apiClient
        .post<ApiResponse<{ accessToken: string }>>('/auth/refresh', {})
        .then(({ data }) => {
          setToken(data.data.accessToken);
          router.replace('/dashboard');
        })
        .catch(() => {
          // Stale state — clear it and show login
          logout();
          setReady(true);
        });
      return;
    }

    // Case 3: not authenticated — show login immediately
    setReady(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Also react to post-login state change so the redirect fires after mutation success
  useEffect(() => {
    if (isAuthenticated && accessToken) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, accessToken, router]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-brand-50 flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-gray-200 border-t-brand animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-brand-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {children}
      </div>
    </div>
  );
}
