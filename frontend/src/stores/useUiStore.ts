import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

type ActiveModule =
  | 'dashboard'
  | 'incoming'
  | 'inventory'
  | 'production'
  | 'quality'
  | 'shipment'
  | 'ai-monitor'
  | 'reports'
  | 'settings'
  | 'users';

type Theme = 'light' | 'dark' | 'system';

interface UiState {
  sidebarCollapsed: boolean;
  sidebarMobileOpen: boolean;
  activeModule: ActiveModule;
  theme: Theme;
  unreadAnomalyCount: number;

  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleMobileSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setActiveModule: (module: ActiveModule) => void;
  setTheme: (theme: Theme) => void;
  setUnreadAnomalyCount: (count: number) => void;
  incrementAnomalyCount: () => void;
  clearAnomalyCount: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      sidebarMobileOpen: false,
      activeModule: 'dashboard',
      theme: 'light',
      unreadAnomalyCount: 0,

      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setSidebarCollapsed: (collapsed) =>
        set({ sidebarCollapsed: collapsed }),

      toggleMobileSidebar: () =>
        set((state) => ({ sidebarMobileOpen: !state.sidebarMobileOpen })),

      setMobileSidebarOpen: (open) =>
        set({ sidebarMobileOpen: open }),

      setActiveModule: (module) =>
        set({ activeModule: module }),

      setTheme: (theme) =>
        set({ theme }),

      setUnreadAnomalyCount: (count) =>
        set({ unreadAnomalyCount: count }),

      incrementAnomalyCount: () =>
        set((state) => ({ unreadAnomalyCount: state.unreadAnomalyCount + 1 })),

      clearAnomalyCount: () =>
        set({ unreadAnomalyCount: 0 }),
    }),
    {
      name: 'kimchi-mes-ui',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
      }),
    }
  )
);
