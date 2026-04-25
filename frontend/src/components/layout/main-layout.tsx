'use client';

import { Sidebar } from './sidebar';
import { Header } from './header';
import { ToastContainer } from '@/components/ui/toast';
import { useUiStore } from '@/stores/useUiStore';
import { twMerge } from 'tailwind-merge';

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { sidebarCollapsed } = useUiStore();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div
        className={twMerge(
          'flex flex-col flex-1 min-w-0 overflow-hidden transition-all duration-300 ease-in-out',
          sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-64'
        )}
      >
        <Header />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 scrollbar-thin">
          {children}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
