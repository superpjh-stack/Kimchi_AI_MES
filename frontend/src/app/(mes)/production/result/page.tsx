'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, TrendingUp, TrendingDown } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useProductionResults } from '@/features/production/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SkeletonTable } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/empty-state';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface ResultRow {
  id: string;
  resultNumber: string;
  itemName: string;
  plannedQty: number;
  actualQty: number;
  goodQty: number;
  defectQty: number;
  achievementRate: number;
  lotNumber: string;
  producedAt: string;
  operatorName: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockResults: ResultRow[] = [
  { id: '1', resultNumber: 'RES-20260424-001', itemName: '포기김치(5kg)', plannedQty: 600, actualQty: 580, goodQty: 565, defectQty: 15, achievementRate: 96.7, lotNumber: 'KK-20260424-KIMCHI-001', producedAt: '2026-04-24T16:00:00Z', operatorName: '이작업자' },
  { id: '2', resultNumber: 'RES-20260424-002', itemName: '깍두기(3kg)', plannedQty: 200, actualQty: 190, goodQty: 185, defectQty: 5, achievementRate: 95.0, lotNumber: 'KK-20260424-KKAKTUGGI-001', producedAt: '2026-04-24T15:00:00Z', operatorName: '박작업자' },
  { id: '3', resultNumber: 'RES-20260423-001', itemName: '열무김치(2kg)', plannedQty: 300, actualQty: 280, goodQty: 265, defectQty: 15, achievementRate: 93.3, lotNumber: 'KK-20260423-YEOLMU-001', producedAt: '2026-04-23T17:00:00Z', operatorName: '최작업자' },
  { id: '4', resultNumber: 'RES-20260422-001', itemName: '총각김치(5kg)', plannedQty: 400, actualQty: 320, goodQty: 310, defectQty: 10, achievementRate: 80.0, lotNumber: 'KK-20260422-CHONGGAK-001', producedAt: '2026-04-22T16:00:00Z', operatorName: '이작업자' },
];

const trendData = [
  { date: '4/19', planned: 600, actual: 580 },
  { date: '4/20', planned: 500, actual: 520 },
  { date: '4/21', planned: 0, actual: 0 },
  { date: '4/22', planned: 700, actual: 650 },
  { date: '4/23', planned: 600, actual: 590 },
  { date: '4/24', planned: 800, actual: 760 },
  { date: '4/25', planned: 700, actual: 430 },
];

const OPERATOR_OPTIONS = [
  { value: '', label: '전체 담당자' },
  { value: 'op1', label: '박작업자' },
  { value: 'op2', label: '이작업자' },
  { value: 'op3', label: '최작업자' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function achievementColor(rate: number): string {
  if (rate >= 90) return 'text-success font-semibold';
  if (rate >= 70) return 'text-warning font-semibold';
  return 'text-danger font-semibold';
}

function defectColor(rate: number): string {
  if (rate <= 5) return 'text-success font-semibold';
  if (rate <= 10) return 'text-warning font-semibold';
  return 'text-danger font-semibold';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductionResultPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (v) params.set(k, v);
        else params.delete(k);
      });
      params.set('page', '1');
      router.push(`?${params.toString()}`);
    },
    [searchParams, router]
  );

  const { data: apiData, isLoading, isError } = useProductionResults({
    page,
    limit,
    search: search || undefined,
    startDate: searchParams.get('startDate') ?? undefined,
    endDate: searchParams.get('endDate') ?? undefined,
  });

  const useMock = isError || !apiData;

  const rows: ResultRow[] = useMock
    ? mockResults.filter((r) => !search || r.resultNumber.includes(search) || r.itemName.includes(search) || r.lotNumber.includes(search))
    : (apiData?.data ?? []).map((r) => ({
        id: r.id,
        resultNumber: r.resultNumber,
        itemName: r.productionPlan.item.nameKo,
        plannedQty: r.productionPlan.plannedQty,
        actualQty: r.actualQty,
        goodQty: r.goodQty,
        defectQty: r.defectQty,
        achievementRate: r.productionPlan.plannedQty > 0
          ? (r.actualQty / r.productionPlan.plannedQty) * 100
          : 0,
        lotNumber: r.lotNumber,
        producedAt: r.producedAt,
        operatorName: r.operator.name,
      }));

  // KPI calculations (based on mock / api data)
  const totalActual = rows.reduce((s, r) => s + r.actualQty, 0);
  const totalPlanned = rows.reduce((s, r) => s + r.plannedQty, 0);
  const totalDefect = rows.reduce((s, r) => s + r.defectQty, 0);
  const overallAchievement = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;
  const overallDefectRate = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;
  const uniqueLots = new Set(rows.map((r) => r.lotNumber)).size;

  const kpiCards = [
    {
      label: '이번달 생산량(kg)',
      value: `${totalActual.toLocaleString()}kg`,
      subLabel: '전월 대비',
      trend: 8.3,
      colorClass: 'text-gray-900',
    },
    {
      label: '달성률(%)',
      value: `${overallAchievement.toFixed(1)}%`,
      subLabel: '계획 대비 실적',
      trend: overallAchievement >= 90 ? 1 : -1,
      colorClass: achievementColor(overallAchievement),
    },
    {
      label: '불량률(%)',
      value: `${overallDefectRate.toFixed(1)}%`,
      subLabel: '전월 대비',
      trend: overallDefectRate <= 5 ? -1 : 1,
      colorClass: defectColor(overallDefectRate),
    },
    {
      label: 'LOT 생성수',
      value: `${uniqueLots}건`,
      subLabel: '이번달 고유 LOT',
      trend: 0,
      colorClass: 'text-info',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">생산 실적</h1>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{kpi.label}</p>
            <p className={`text-2xl font-bold mb-1 ${kpi.colorClass}`}>{kpi.value}</p>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              {kpi.trend > 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-success" />
              ) : kpi.trend < 0 ? (
                <TrendingDown className="h-3.5 w-3.5 text-danger" />
              ) : null}
              <span>{kpi.subLabel}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Trend chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-800 mb-4">일별 생산량 추이 (최근 7일)</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={trendData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} unit="kg" />
            <Tooltip formatter={(v: number) => `${v.toLocaleString()}kg`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="planned" name="계획" fill="#93c5fd" radius={[3, 3, 0, 0]} />
            <Bar dataKey="actual" name="실적" fill="#3b82f6" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-64">
          <Input
            placeholder="실적번호, LOT번호, 품목 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ search });
            }}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-40">
          <Select
            options={OPERATOR_OPTIONS}
            value={searchParams.get('operator') ?? ''}
            onChange={(e) => updateParams({ operator: e.target.value })}
          />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="date"
            className="w-40"
            value={searchParams.get('startDate') ?? ''}
            onChange={(e) => updateParams({ startDate: e.target.value })}
          />
          <span className="text-gray-400 text-sm">~</span>
          <Input
            type="date"
            className="w-40"
            value={searchParams.get('endDate') ?? ''}
            onChange={(e) => updateParams({ endDate: e.target.value })}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => updateParams({ search })}
          className="h-11"
        >
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={8} cols={10} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="생산 실적이 없습니다"
          description="조건에 맞는 생산 실적을 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>실적번호</TableHead>
                <TableHead>품목명</TableHead>
                <TableHead>계획수량</TableHead>
                <TableHead>실제생산량</TableHead>
                <TableHead>양품량</TableHead>
                <TableHead>불량량</TableHead>
                <TableHead>달성률</TableHead>
                <TableHead>LOT번호</TableHead>
                <TableHead>생산일</TableHead>
                <TableHead>담당자</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const defectRate = r.actualQty > 0 ? (r.defectQty / r.actualQty) * 100 : 0;
                const hasDefect = r.defectQty > 0;
                return (
                  <TableRow
                    key={r.id}
                    className={hasDefect ? 'bg-amber-50' : ''}
                  >
                    <TableCell className="font-mono text-xs font-medium text-gray-900">
                      {r.resultNumber}
                    </TableCell>
                    <TableCell className="font-medium">{r.itemName}</TableCell>
                    <TableCell>{r.plannedQty.toLocaleString()}kg</TableCell>
                    <TableCell>{r.actualQty.toLocaleString()}kg</TableCell>
                    <TableCell className="text-success font-medium">
                      {r.goodQty.toLocaleString()}kg
                    </TableCell>
                    <TableCell className={r.defectQty > 0 ? 'text-danger font-medium' : 'text-gray-500'}>
                      {r.defectQty > 0 ? `${r.defectQty.toLocaleString()}kg` : '-'}
                    </TableCell>
                    <TableCell>
                      <span className={achievementColor(r.achievementRate)}>
                        {r.achievementRate.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{r.lotNumber}</TableCell>
                    <TableCell className="text-xs text-gray-500">
                      {format(new Date(r.producedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                    </TableCell>
                    <TableCell>{r.operatorName}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
