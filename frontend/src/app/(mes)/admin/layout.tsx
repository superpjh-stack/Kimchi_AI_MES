'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/useAuthStore';

// Admin 섹션은 EXECUTIVE(경영진) 또는 MANAGER(공장장)만 접근 가능
// DB user_role_enum: EXECUTIVE | MANAGER | QUALITY_MANAGER | OPERATOR
const ADMIN_ROLES = ['EXECUTIVE', 'MANAGER'] as const;

function hasAdminAccess(role?: string): boolean {
  return ADMIN_ROLES.includes(role as typeof ADMIN_ROLES[number]);
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.replace('/login');
      return;
    }
    if (!hasAdminAccess(user.role)) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || !user || !hasAdminAccess(user.role)) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand" />
      </div>
    );
  }

  return <>{children}</>;
}
