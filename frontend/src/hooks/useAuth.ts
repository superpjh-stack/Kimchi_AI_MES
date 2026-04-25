import { useAuthStore } from '@/stores/useAuthStore';
import type { UserRole } from '@/types';

export function useAuth() {
  const { user, isAuthenticated, logout, accessToken } = useAuthStore();

  const hasRole = (...roles: UserRole[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const isAdmin = () => hasRole('ADMIN');
  const isManager = () => hasRole('ADMIN', 'MANAGER');
  const isQualityManager = () => hasRole('ADMIN', 'MANAGER', 'QUALITY_MANAGER');

  return {
    user,
    isAuthenticated,
    accessToken,
    logout,
    hasRole,
    isAdmin,
    isManager,
    isQualityManager,
  };
}
