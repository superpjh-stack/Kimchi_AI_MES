'use client';

import { useState, useEffect, ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  PackageSearch,
  PackageCheck,
  ClipboardList,
  Tag,
  Warehouse,
  ArrowLeftRight,
  BellRing,
  FlaskConical,
  Layers,
  Thermometer,
  CalendarClock,
  Truck,
  FilePenLine,
  Printer,
  History,
  Factory,
  ListOrdered,
  BarChart2,
  GitBranch,
  ClipboardCheck,
  ShieldCheck,
  Users,
  UserCog,
  Settings,
  ScrollText,
  BookOpen,
  Package,
  Building2,
  Workflow,
  Ruler,
  Database,
  Activity,
  Download,
  Upload,
  Plug,
  BrainCircuit,
  AlertTriangle,
  Microscope,
  LineChart,
  MessageSquare,
  TrendingUp,
  PieChart,
  Target,
  FileBarChart,
  CalendarDays,
  ChevronDown,
  LogOut,
  X,
  SlidersHorizontal,
  Eye,
  EyeOff,
  CheckCheck,
} from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { useUiStore } from '@/stores/useUiStore';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  isAI?: boolean;
  badge?: { text: string; variant: 'default' | 'ai' | 'danger' };
}

interface NavGroup {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  items: NavItem[];
  adminOnly?: boolean;
  isAI?: boolean;
  defaultOpen?: boolean;
}

const navGroups: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'AI 대시보드',
    icon: LayoutDashboard,
    defaultOpen: true,
    items: [
      { href: '/dashboard', label: 'AI 대시보드', icon: LayoutDashboard },
    ],
  },
  {
    id: 'raw-material',
    label: '원재료 관리',
    icon: PackageSearch,
    defaultOpen: true,
    items: [
      { href: '/incoming', label: '입고 관리', icon: PackageCheck },
      { href: '/incoming/inspection', label: '입고 검사', icon: ClipboardList },
      { href: '/incoming/lot', label: 'LOT 관리', icon: Tag },
      { href: '/inventory', label: '재고 현황', icon: Warehouse },
      { href: '/inventory/adjust', label: '재고 조정', icon: ArrowLeftRight },
      { href: '/inventory/alert', label: '재고 알림', icon: BellRing },
    ],
  },
  {
    id: 'fermentation',
    label: '숙성발효관리',
    icon: FlaskConical,
    defaultOpen: false,
    items: [
      { href: '/fermentation', label: '발효 현황', icon: FlaskConical },
      { href: '/fermentation/lot', label: '발효 LOT', icon: Layers },
      { href: '/fermentation/sensor', label: '센서 데이터', icon: Thermometer },
      { href: '/fermentation/schedule', label: '발효 일정', icon: CalendarClock },
    ],
  },
  {
    id: 'shipment',
    label: '포장출하관리',
    icon: Truck,
    defaultOpen: false,
    items: [
      { href: '/shipment', label: '출하 현황', icon: Truck },
      { href: '/shipment/order', label: '출하 지시', icon: FilePenLine },
      { href: '/shipment/label', label: '라벨 출력', icon: Printer },
      { href: '/shipment/history', label: '출하 이력', icon: History },
    ],
  },
  {
    id: 'production',
    label: '공정관리',
    icon: Factory,
    defaultOpen: false,
    items: [
      { href: '/production', label: '생산 현황', icon: Factory },
      { href: '/production/order', label: '생산 지시', icon: ListOrdered },
      { href: '/production/result', label: '생산 실적', icon: BarChart2 },
      { href: '/production/process', label: '공정 흐름', icon: GitBranch },
      { href: '/quality', label: '품질 검사', icon: ClipboardCheck },
      { href: '/quality/haccp', label: 'HACCP 관리', icon: ShieldCheck },
    ],
  },
  {
    id: 'admin',
    label: '사용자/시스템관리',
    icon: ShieldCheck,
    adminOnly: true,
    defaultOpen: false,
    items: [
      { href: '/admin/users', label: '사용자 관리', icon: Users, adminOnly: true },
      { href: '/admin/roles', label: '권한 관리', icon: UserCog, adminOnly: true },
      { href: '/admin/settings', label: '시스템 설정', icon: Settings, adminOnly: true },
      { href: '/admin/audit-log', label: '감사 로그', icon: ScrollText, adminOnly: true },
    ],
  },
  {
    id: 'master',
    label: '기준정보관리',
    icon: BookOpen,
    defaultOpen: false,
    items: [
      { href: '/master/items', label: '품목 마스터', icon: Package },
      { href: '/master/suppliers', label: '공급업체', icon: Building2 },
      { href: '/master/processes', label: '공정 코드', icon: Workflow },
      { href: '/master/units', label: '단위 관리', icon: Ruler },
    ],
  },
  {
    id: 'data-hub',
    label: '데이터허브',
    icon: Database,
    defaultOpen: false,
    items: [
      { href: '/data-hub/influx', label: '시계열 데이터', icon: Activity },
      { href: '/data-hub/export', label: '데이터 내보내기', icon: Download },
      { href: '/data-hub/import', label: '데이터 가져오기', icon: Upload },
      { href: '/data-hub/api', label: 'API 연동 현황', icon: Plug },
    ],
  },
  {
    id: 'ai-agent',
    label: 'AI Agent',
    icon: BrainCircuit,
    isAI: true,
    defaultOpen: true,
    items: [
      {
        href: '/ai-agent/anomaly',
        label: '이상감지',
        icon: AlertTriangle,
        isAI: true,
        badge: { text: 'LIVE', variant: 'ai' },
      },
      { href: '/ai-agent/quality', label: '품질 예측', icon: Microscope, isAI: true },
      { href: '/ai-agent/production', label: '생산 최적화', icon: LineChart, isAI: true },
      { href: '/ai-agent/chat', label: 'AI 채팅', icon: MessageSquare, isAI: true },
      { href: '/ai-agent/logs', label: 'AI 이력', icon: ScrollText, isAI: true },
    ],
  },
  {
    id: 'kpi',
    label: 'KPI 관리',
    icon: TrendingUp,
    defaultOpen: false,
    items: [
      { href: '/kpi/dashboard', label: 'KPI 대시보드', icon: PieChart },
      { href: '/kpi/goals', label: '목표 설정', icon: Target },
      { href: '/kpi/report', label: 'KPI 리포트', icon: FileBarChart },
      { href: '/kpi/monthly', label: '월간 요약', icon: CalendarDays },
    ],
  },
];

const roleLabels: Record<string, string> = {
  EXECUTIVE: '경영진',
  MANAGER: '공장장',
  QUALITY_MANAGER: '품질담당',
  OPERATOR: '작업자',
};

const roleBadgeVariants: Record<string, 'brand' | 'ai' | 'success' | 'default'> = {
  EXECUTIVE: 'brand',
  MANAGER: 'ai',
  QUALITY_MANAGER: 'success',
  OPERATOR: 'default',
};

function buildInitialOpenState(pathname: string): Record<string, boolean> {
  const state: Record<string, boolean> = {};
  for (const group of navGroups) {
    const hasActiveItem = group.items.some((item) => pathname.startsWith(item.href));
    state[group.id] = hasActiveItem || (group.defaultOpen ?? false);
  }
  return state;
}

// ─── Sidebar inner content ────────────────────────────────────────────────────

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const { hiddenGroups, toggleGroupVisibility } = useUiStore();
  const { user, logout, isAdmin } = useAuth();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    buildInitialOpenState(pathname)
  );
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const group of navGroups) {
        const hasActiveItem = group.items.some((item) => pathname.startsWith(item.href));
        if (hasActiveItem) next[group.id] = true;
      }
      return next;
    });
  }, [pathname]);

  const toggleGroup = (id: string) => {
    if (isEditMode) return;
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // All groups the user has role access to
  const eligibleGroups = navGroups.filter((group) => {
    if (group.adminOnly) return isAdmin();
    return true;
  });

  // In edit mode show all eligible; otherwise filter out hidden ones
  const displayedGroups = isEditMode
    ? eligibleGroups
    : eligibleGroups.filter((g) => !hiddenGroups.includes(g.id));

  return (
    <aside className="flex flex-col h-full w-64 bg-white border-r border-gray-200">
      {/* Logo */}
      <div className="flex items-center px-4 h-16 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 h-8 w-8 rounded-lg bg-brand flex items-center justify-center">
            <span className="text-white font-bold text-sm">K</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 leading-tight truncate">꽃순이김치</p>
            <p className="text-xs text-brand font-semibold">AI MES</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 scrollbar-thin">
        <ul className="space-y-0.5">
          {displayedGroups.map((group) => {
            const GroupIcon = group.icon;
            const isOpen = openGroups[group.id] ?? false;
            const hasActiveItem = group.items.some((item) => pathname.startsWith(item.href));
            const isHidden = hiddenGroups.includes(group.id);

            return (
              <li key={group.id}>
                {/* Group header */}
                <button
                  onClick={() => toggleGroup(group.id)}
                  className={twMerge(
                    'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wide transition-all duration-150 min-h-[36px]',
                    isEditMode
                      ? isHidden
                        ? 'text-gray-300 bg-gray-50/50'
                        : 'text-gray-500 hover:bg-gray-50'
                      : hasActiveItem
                      ? group.isAI
                        ? 'text-purple-600 bg-purple-50'
                        : 'text-brand bg-brand-50/60'
                      : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  )}
                  aria-expanded={isOpen}
                >
                  <GroupIcon className="h-4 w-4 flex-shrink-0" />
                  <span className="flex-1 text-left truncate">{group.label}</span>

                  {isEditMode ? (
                    /* Eye toggle in edit mode */
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGroupVisibility(group.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleGroupVisibility(group.id);
                        }
                      }}
                      className={twMerge(
                        'p-1 rounded transition-colors',
                        isHidden
                          ? 'text-gray-300 hover:text-gray-500'
                          : 'text-brand hover:text-brand/70'
                      )}
                      aria-label={isHidden ? '메뉴 표시' : '메뉴 숨기기'}
                    >
                      {isHidden ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </span>
                  ) : (
                    <ChevronDown
                      className={twMerge(
                        'h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200',
                        isOpen ? 'rotate-180' : ''
                      )}
                    />
                  )}
                </button>

                {/* Group items — animated accordion (hidden in edit mode) */}
                {!isEditMode && (
                  <ul
                    className={twMerge(
                      'overflow-hidden transition-all duration-200 ease-in-out',
                      isOpen ? 'max-h-96' : 'max-h-0'
                    )}
                  >
                    <div className="mt-0.5 ml-2 space-y-0.5 border-l border-gray-100 pl-2 pb-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = pathname.startsWith(item.href);

                        return (
                          <li key={item.href} className="list-none">
                            <Link
                              href={item.href}
                              onClick={() => onClose?.()}
                              className={twMerge(
                                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 min-h-[40px]',
                                active
                                  ? item.isAI
                                    ? 'bg-purple-50 text-purple-700 border-l-[3px] border-purple-500 -ml-[3px] pl-[14px] rounded-l-none'
                                    : 'bg-brand-50 text-brand border-l-[3px] border-brand -ml-[3px] pl-[14px] rounded-l-none'
                                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                              )}
                            >
                              <Icon
                                className={twMerge(
                                  'h-4 w-4 flex-shrink-0',
                                  active
                                    ? item.isAI
                                      ? 'text-purple-600'
                                      : 'text-brand'
                                    : 'text-gray-400'
                                )}
                              />
                              <span className="flex-1 truncate">{item.label}</span>
                              {item.badge && (
                                <span
                                  className={twMerge(
                                    'ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold',
                                    item.badge.variant === 'ai'
                                      ? 'bg-purple-100 text-purple-700'
                                      : item.badge.variant === 'danger'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-gray-100 text-gray-600'
                                  )}
                                >
                                  {item.badge.text}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </div>
                  </ul>
                )}
              </li>
            );
          })}
        </ul>

        {/* Edit mode toggle */}
        <div className="mt-3 px-1">
          <button
            onClick={() => setIsEditMode((v) => !v)}
            className={twMerge(
              'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors',
              isEditMode
                ? 'bg-brand text-white'
                : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
            )}
          >
            {isEditMode ? (
              <>
                <CheckCheck className="h-3.5 w-3.5" />
                <span>메뉴 설정 완료</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>메뉴 설정</span>
              </>
            )}
          </button>
        </div>
      </nav>

      {/* User info */}
      <div className="border-t border-gray-100 p-3 flex-shrink-0">
        {user && (
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
              <span className="text-brand font-semibold text-sm">
                {user.name.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
              <Badge variant={roleBadgeVariants[user.role] ?? 'default'} className="text-[10px] px-1.5 py-0">
                {roleLabels[user.role] ?? user.role}
              </Badge>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-gray-400 hover:text-danger hover:bg-danger-bg transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
              aria-label="로그아웃"
              title="로그아웃"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

// ─── Sidebar wrapper ──────────────────────────────────────────────────────────

export function Sidebar() {
  const { sidebarCollapsed, sidebarMobileOpen, setMobileSidebarOpen } = useUiStore();

  return (
    <>
      {/* Desktop sidebar — flex child, slides by width */}
      <div
        className={twMerge(
          'hidden lg:block flex-shrink-0 transition-all duration-300 ease-in-out overflow-hidden',
          sidebarCollapsed ? 'w-0' : 'w-64'
        )}
      >
        <SidebarContent />
      </div>

      {/* Mobile backdrop */}
      <div
        className={twMerge(
          'fixed inset-0 z-40 lg:hidden transition-opacity duration-300',
          sidebarMobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setMobileSidebarOpen(false)}
      >
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      </div>

      {/* Mobile sidebar — overlay with translateX */}
      <div
        className={twMerge(
          'fixed inset-y-0 left-0 z-50 lg:hidden transition-transform duration-300 ease-in-out',
          sidebarMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="relative">
          <SidebarContent onClose={() => setMobileSidebarOpen(false)} />
          <button
            className="absolute right-3 top-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}
