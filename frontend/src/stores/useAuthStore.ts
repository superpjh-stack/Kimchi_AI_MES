import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;  // memory only — NOT persisted
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  setToken: (token: string) => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,

      login: (user: User, token: string) => {
        set({
          user,
          accessToken: token,
          isAuthenticated: true,
        });
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        });
      },

      setToken: (token: string) => {
        set({ accessToken: token });
      },

      setUser: (user: User) => {
        set({ user });
      },
    }),
    {
      name: 'kimchi-mes-auth',
      storage: createJSONStorage(() => localStorage),
      // accessToken은 XSS 탈취 방지를 위해 localStorage에 저장하지 않음
      // 새로고침 시 /auth/refresh (httpOnly 쿠키) 로 재발급
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
