import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

type Theme = 'light' | 'dark' | 'system';

interface UiState {
  sidebarCollapsed: boolean;
  sidebarMobileOpen: boolean;
  theme: Theme;
  unreadAnomalyCount: number;
  hiddenGroups: string[];

  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleMobileSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setTheme: (theme: Theme) => void;
  setUnreadAnomalyCount: (count: number) => void;
  incrementAnomalyCount: () => void;
  clearAnomalyCount: () => void;
  toggleGroupVisibility: (id: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      sidebarMobileOpen: false,
      theme: 'light',
      unreadAnomalyCount: 0,
      hiddenGroups: [],

      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setSidebarCollapsed: (collapsed) =>
        set({ sidebarCollapsed: collapsed }),

      toggleMobileSidebar: () =>
        set((state) => ({ sidebarMobileOpen: !state.sidebarMobileOpen })),

      setMobileSidebarOpen: (open) =>
        set({ sidebarMobileOpen: open }),

      setTheme: (theme) =>
        set({ theme }),

      setUnreadAnomalyCount: (count) =>
        set({ unreadAnomalyCount: count }),

      incrementAnomalyCount: () =>
        set((state) => ({ unreadAnomalyCount: state.unreadAnomalyCount + 1 })),

      clearAnomalyCount: () =>
        set({ unreadAnomalyCount: 0 }),

      toggleGroupVisibility: (id) =>
        set((state) => ({
          hiddenGroups: state.hiddenGroups.includes(id)
            ? state.hiddenGroups.filter((g) => g !== id)
            : [...state.hiddenGroups, id],
        })),
    }),
    {
      name: 'kimchi-mes-ui',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
        hiddenGroups: state.hiddenGroups,
      }),
    }
  )
);
