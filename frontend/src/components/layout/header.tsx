'use client';

import { usePathname } from 'next/navigation';
import { Bell, Menu, Clock } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useEffect, useState } from 'react';
import { useUiStore } from '@/stores/useUiStore';
import { useAuth } from '@/hooks/useAuth';

const breadcrumbMap: Record<string, string[]> = {
  '/dashboard': ['대시보드'],
  '/incoming': ['입고검사', '입고 검사 관리'],
  '/inventory': ['재고관리', '재고 현황'],
  '/production': ['생산관리', '생산 관리'],
  '/quality': ['품질검사', '품질 검사'],
  '/shipment': ['출하관리', '출하 관리'],
  '/ai-monitor': ['AI 모니터링', 'AI 이상감지 모니터'],
  '/reports': ['보고서', '보고서'],
  '/settings': ['설정', '시스템 설정'],
  '/users': ['사용자 관리', '사용자 관리'],
};

function getBreadcrumbs(pathname: string): string[] {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return ['대시보드'];

  const base = `/${segments[0]}`;
  const crumbs = breadcrumbMap[base] ?? [segments[0]];

  if (segments.length > 1) {
    crumbs.push(segments[1] === '[id]' ? '상세' : `#${segments[1]}`);
  }

  return crumbs;
}

export function Header() {
  const pathname = usePathname();
  const { toggleMobileSidebar, toggleSidebar, unreadAnomalyCount, clearAnomalyCount } = useUiStore();
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 flex-shrink-0">
      {/* Left: hamburger + breadcrumb */}
      <div className="flex items-center gap-3">
        {/* Desktop toggle */}
        <button
          onClick={toggleSidebar}
          className="hidden lg:flex p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors min-h-[44px] min-w-[44px] items-center justify-center"
          aria-label="사이드바 토글"
        >
          <Menu className="h-5 w-5" />
        </button>
        {/* Mobile toggle */}
        <button
          onClick={toggleMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="메뉴 열기"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="breadcrumb">
          <ol className="flex items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                {idx > 0 && (
                  <span className="text-gray-300">/</span>
                )}
                <span
                  className={twMerge(
                    idx === breadcrumbs.length - 1
                      ? 'font-semibold text-gray-900'
                      : 'text-gray-400'
                  )}
                >
                  {crumb}
                </span>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      {/* Right: time + notifications + user */}
      <div className="flex items-center gap-2">
        {/* Date/time */}
        <div className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 mr-2">
          <Clock className="h-4 w-4" />
          <time dateTime={currentTime.toISOString()}>
            {format(currentTime, 'yyyy.MM.dd (EEE) HH:mm:ss', { locale: ko })}
          </time>
        </div>

        {/* Notification bell */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) clearAnomalyCount();
            }}
            className="relative p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={`알림 ${unreadAnomalyCount > 0 ? `(${unreadAnomalyCount}건 미확인)` : ''}`}
          >
            <Bell className="h-5 w-5" />
            {unreadAnomalyCount > 0 && (
              <span className="absolute top-2 right-2 h-4 min-w-[16px] rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center px-0.5">
                {unreadAnomalyCount > 99 ? '99+' : unreadAnomalyCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-xl z-30 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-900">AI 이상감지 알림</h3>
              </div>
              <div className="p-4 text-sm text-gray-500 text-center">
                <p>실시간 이상감지 알림이 여기에 표시됩니다.</p>
                <p className="mt-1 text-xs">AI 모니터링 페이지에서 확인하세요.</p>
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-gray-100">
            <div className="h-8 w-8 rounded-full bg-brand-100 flex items-center justify-center">
              <span className="text-brand font-semibold text-sm">
                {user.name.charAt(0)}
              </span>
            </div>
            <span className="hidden sm:block text-sm font-medium text-gray-700">
              {user.name}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
