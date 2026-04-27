'use client';

import { useMemo } from 'react';
import {
  Factory,
  CheckCircle,
  AlertTriangle,
  PackageX,
  RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  useDashboardKpis,
  useProductionTrend,
  useAnomalyStats,
  useInventoryStatus,
} from '@/features/dashboard/api';
import { useRecentAnomalies } from '@/features/ai/api';
import { KpiCard } from '@/components/charts/kpi-card';
import { ProductionChart } from '@/components/charts/production-chart';
import { QualityGauge } from '@/components/charts/quality-gauge';
import { AnomalyTimeline } from '@/components/charts/anomaly-timeline';
import { InventoryPie } from '@/components/charts/inventory-pie';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { KpiCardSkeleton, SkeletonTable } from '@/components/ui/loading';
import { AnomalySeverityBadgeComp } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAnomalyStream } from '@/lib/websocket';
import type { Metadata } from 'next';

export default function DashboardPage() {
  const { data: kpis, isLoading: kpisLoading, refetch: refetchKpis } = useDashboardKpis();
  const { data: productionTrend, isLoading: trendLoading } = useProductionTrend(7);
  const { data: anomalyStats, isLoading: anomalyLoading } = useAnomalyStats(24);
  const { data: inventoryComposition, isLoading: inventoryLoading } = useInventoryStatus();
  const { data: recentAnomalies } = useRecentAnomalies(5);

  // Real-time anomaly stream from WebSocket
  const liveAnomalies = useAnomalyStream();

  const mergedAnomalies = useMemo(() => {
    const live = liveAnomalies ?? [];
    const fetched = recentAnomalies ?? [];
    const seen = new Set<string>();
    return [...live, ...fetched]
      .filter((a) => {
        if (seen.has(a.id)) return false;
        seen.add(a.id);
        return true;
      })
      .slice(0, 5);
  }, [liveAnomalies, recentAnomalies]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">대시보드</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {format(new Date(), 'yyyy년 MM월 dd일 (EEE) 기준', { locale: ko })}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => refetchKpis()}
        >
          새로고침
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpisLoading ? (
          Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              title="오늘 생산량"
              value={kpis?.todayProduction.value ?? 0}
              unit={kpis?.todayProduction.unit ?? 'kg'}
              trend={kpis?.todayProduction.trend}
              previousLabel="어제 대비"
              icon={<Factory className="h-5 w-5" />}
              iconBgClass="bg-brand-50 text-brand"
            />
            <KpiCard
              title="품질 합격률"
              value={`${(kpis?.qualityPassRate.value ?? 0).toFixed(1)}%`}
              trend={kpis?.qualityPassRate.trend}
              previousLabel="전주 대비"
              icon={<CheckCircle className="h-5 w-5" />}
              iconBgClass="bg-green-50 text-success"
            />
            <KpiCard
              title="이상감지 건수"
              value={kpis?.anomalyCount.value ?? 0}
              unit="건"
              trend={
                kpis?.anomalyCount.trend !== undefined
                  ? -kpis.anomalyCount.trend
                  : undefined
              }
              previousLabel="어제 대비"
              icon={<AlertTriangle className="h-5 w-5" />}
              iconBgClass="bg-amber-50 text-warning"
              highlight={(kpis?.anomalyCount.criticalCount ?? 0) > 0}
            />
            <KpiCard
              title="재고 부족 품목"
              value={kpis?.lowStockCount.value ?? 0}
              unit="종"
              icon={<PackageX className="h-5 w-5" />}
              iconBgClass="bg-red-50 text-danger"
              highlight={(kpis?.lowStockCount.value ?? 0) > 0}
            />
          </>
        )}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Production trend */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>생산 추이 (7일)</CardTitle>
          </CardHeader>
          <CardContent>
            {trendLoading ? (
              <div className="h-72 flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-gray-200 border-t-brand animate-spin" />
              </div>
            ) : productionTrend && productionTrend.length > 0 ? (
              <ProductionChart data={productionTrend} height={280} />
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-gray-400">
                생산 데이터가 없습니다
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quality gauge + Anomaly timeline */}
        <div className="flex flex-col gap-4">
          <Card className="flex-1">
            <CardHeader>
              <CardTitle>품질 합격률</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-center">
              <QualityGauge
                passRate={kpis?.qualityPassRate.value ?? 0}
                height={180}
              />
            </CardContent>
          </Card>

          <Card className="flex-1">
            <CardHeader>
              <CardTitle>이상감지 추이 (24h)</CardTitle>
            </CardHeader>
            <CardContent>
              {anomalyLoading ? (
                <div className="h-36 flex items-center justify-center">
                  <div className="h-6 w-6 rounded-full border-2 border-gray-200 border-t-brand animate-spin" />
                </div>
              ) : anomalyStats && anomalyStats.length > 0 ? (
                <AnomalyTimeline data={anomalyStats} height={140} />
              ) : (
                <div className="h-36 flex items-center justify-center text-sm text-gray-400">
                  이상감지 없음
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Inventory composition */}
        <Card>
          <CardHeader>
            <CardTitle>재고 구성 현황</CardTitle>
          </CardHeader>
          <CardContent>
            {inventoryLoading ? (
              <div className="h-72 flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-gray-200 border-t-brand animate-spin" />
              </div>
            ) : inventoryComposition && inventoryComposition.length > 0 ? (
              <InventoryPie data={inventoryComposition} height={280} />
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-gray-400">
                재고 데이터가 없습니다
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent alerts */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>최근 AI 이상감지 알림</CardTitle>
            <a href="/ai-monitor" className="text-sm text-brand font-medium hover:underline">
              전체보기
            </a>
          </CardHeader>
          <CardContent>
            {mergedAnomalies.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle className="h-8 w-8 text-success mb-2" />
                <p className="text-sm font-medium text-gray-700">이상감지 없음</p>
                <p className="text-xs text-gray-400 mt-1">모든 설비가 정상 작동 중입니다</p>
              </div>
            ) : (
              <div className="space-y-3">
                {mergedAnomalies.map((anomaly) => (
                  <div
                    key={anomaly.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {anomaly.equipment.name}
                        </span>
                        <AnomalySeverityBadgeComp severity={anomaly.severity} />
                      </div>
                      <p className="text-xs text-gray-500 truncate">{anomaly.description}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {anomaly.detectedAt
                          ? format(new Date(anomaly.detectedAt), 'MM/dd HH:mm:ss', { locale: ko })
                          : '-'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
