'use client';

import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { FlaskConical, CalendarClock, AlertTriangle, CheckCircle, Search } from 'lucide-react';
import { format, isToday, isThisMonth } from 'date-fns';
import { ko } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import { useFermentationLotList } from '@/features/fermentation/api';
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
import { Badge } from '@/components/ui/badge';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const mockFermentationLots = [
  {
    id: '1',
    lotNumber: 'FERM-20260425-001',
    itemName: '포기김치(5kg)',
    currentPhase: 'FERMENTING',
    startDate: '2026-04-23',
    expectedEndDate: '2026-04-26',
    batchSizeKg: 500,
    temperature: 4.2,
    phLevel: 4.5,
    salinityLevel: 2.1,
    status: 'ACTIVE',
  },
  {
    id: '2',
    lotNumber: 'FERM-20260425-002',
    itemName: '깍두기(3kg)',
    currentPhase: 'SALTING',
    startDate: '2026-04-25',
    expectedEndDate: '2026-04-28',
    batchSizeKg: 300,
    temperature: 2.5,
    phLevel: 6.8,
    salinityLevel: 3.2,
    status: 'ACTIVE',
  },
  {
    id: '3',
    lotNumber: 'FERM-20260424-001',
    itemName: '열무김치(2kg)',
    currentPhase: 'COMPLETED',
    startDate: '2026-04-21',
    expectedEndDate: '2026-04-24',
    batchSizeKg: 200,
    temperature: null,
    phLevel: 4.3,
    salinityLevel: 2.0,
    status: 'COMPLETED',
  },
  {
    id: '4',
    lotNumber: 'FERM-20260425-003',
    itemName: '총각김치(5kg)',
    currentPhase: 'MIXING',
    startDate: '2026-04-25',
    expectedEndDate: '2026-04-27',
    batchSizeKg: 400,
    temperature: 15,
    phLevel: 6.5,
    salinityLevel: 2.8,
    status: 'ACTIVE',
  },
  {
    id: '5',
    lotNumber: 'FERM-20260424-002',
    itemName: '포기김치(5kg)',
    currentPhase: 'FERMENTING',
    startDate: '2026-04-22',
    expectedEndDate: '2026-04-25',
    batchSizeKg: 600,
    temperature: 4.8,
    phLevel: 4.6,
    salinityLevel: 2.2,
    status: 'ACTIVE',
  },
  {
    id: '6',
    lotNumber: 'FERM-20260423-001',
    itemName: '깍두기(3kg)',
    currentPhase: 'FAILED',
    startDate: '2026-04-20',
    expectedEndDate: '2026-04-23',
    batchSizeKg: 250,
    temperature: null,
    phLevel: 3.8,
    salinityLevel: 4.5,
    status: 'FAILED',
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isTempOutOfRange(temp: number | null | undefined): boolean {
  if (temp == null) return false;
  return temp < 0 || temp > 10;
}

function isPhOutOfRange(ph: number | null | undefined, phase: string): boolean {
  if (ph == null) return false;
  if (phase !== 'FERMENTING') return false;
  return ph < 4.2 || ph > 4.8;
}

const PHASE_LABELS: Record<string, string> = {
  SALTING: '절임',
  MIXING: '혼합',
  FERMENTING: '발효',
  COMPLETED: '완료',
  FAILED: '실패',
};

const PHASE_COLORS: Record<string, string> = {
  SALTING: 'bg-blue-100 text-blue-700',
  MIXING: 'bg-orange-100 text-orange-700',
  FERMENTING: 'bg-brand-50 text-brand',
  COMPLETED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: '진행중',
  COMPLETED: '완료',
  FAILED: '실패',
  PAUSED: '일시정지',
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
  PAUSED: 'bg-gray-100 text-gray-600',
};

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'ACTIVE', label: '진행중' },
  { value: 'COMPLETED', label: '완료' },
  { value: 'FAILED', label: '실패' },
  { value: 'PAUSED', label: '일시정지' },
];

const PHASE_OPTIONS = [
  { value: '', label: '전체 단계' },
  { value: 'SALTING', label: '절임' },
  { value: 'MIXING', label: '혼합' },
  { value: 'FERMENTING', label: '발효' },
  { value: 'COMPLETED', label: '완료' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function FermentationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? '');
  const [phaseFilter, setPhaseFilter] = useState(searchParams.get('phase') ?? '');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') ?? '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') ?? '');

  const { data, isLoading } = useFermentationLotList({
    status: statusFilter || undefined,
    search: search || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  // Always fall back to mock data if API has no results or errors
  const lots = (data?.data?.length ? data.data : null) ?? mockFermentationLots;

  // Filter mock data client-side when using fallback
  const filteredLots = (data?.data?.length ? lots : mockFermentationLots).filter((lot) => {
    const matchStatus = !statusFilter || lot.status === statusFilter;
    const matchPhase = !phaseFilter || lot.currentPhase === phaseFilter;
    const matchSearch =
      !search ||
      lot.lotNumber.toLowerCase().includes(search.toLowerCase()) ||
      (lot as { itemName?: string }).itemName?.toLowerCase().includes(search.toLowerCase()) ||
      ('item' in lot && (lot as { item?: { name: string } }).item?.name
        ?.toLowerCase()
        .includes(search.toLowerCase()));
    return matchStatus && matchPhase && matchSearch;
  });

  // Stat calculations
  const activeLots = mockFermentationLots.filter((l) => l.status === 'ACTIVE').length;
  const todayEndLots = mockFermentationLots.filter((l) =>
    isToday(new Date(l.expectedEndDate))
  ).length;
  const anomalyLots = mockFermentationLots.filter(
    (l) => isTempOutOfRange(l.temperature) || isPhOutOfRange(l.phLevel, l.currentPhase)
  ).length;
  const completedThisMonth = mockFermentationLots.filter(
    (l) => l.status === 'COMPLETED' && isThisMonth(new Date(l.expectedEndDate))
  ).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">숙성발효 관리</h1>
          <span className="inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-50 text-brand">
            실시간 발효 현황 모니터링
          </span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <FlaskConical className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-blue-600 font-medium">발효중 LOTs</p>
            <p className="text-2xl font-bold text-blue-700">{activeLots}</p>
          </div>
        </div>
        <div className="bg-amber-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg">
            <CalendarClock className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xs text-amber-600 font-medium">오늘 완료예정</p>
            <p className="text-2xl font-bold text-amber-700">{todayEndLots}</p>
          </div>
        </div>
        <div className="bg-red-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-red-100 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <p className="text-xs text-red-600 font-medium">이상 감지</p>
            <p className="text-2xl font-bold text-red-700">{anomalyLots}</p>
          </div>
        </div>
        <div className="bg-green-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">
            <CheckCircle className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-green-600 font-medium">이번달 완료</p>
            <p className="text-2xl font-bold text-green-700">{completedThisMonth}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-56">
          <Input
            placeholder="LOT번호, 품목명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-36">
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
        <div className="w-36">
          <Select
            options={PHASE_OPTIONS}
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
          />
        </div>
        <div className="flex gap-2 items-center">
          <Input
            type="date"
            className="w-40"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="text-gray-400 text-sm">~</span>
          <Input
            type="date"
            className="w-40"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <Button variant="outline" className="h-11">
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={6} cols={9} />
      ) : filteredLots.length === 0 ? (
        <EmptyState
          title="발효 LOT이 없습니다"
          description="조건에 맞는 발효 LOT을 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>발효LOT번호</TableHead>
                <TableHead>품목명</TableHead>
                <TableHead>현재단계</TableHead>
                <TableHead>시작일</TableHead>
                <TableHead>예상완료일</TableHead>
                <TableHead>배치량</TableHead>
                <TableHead>현재온도</TableHead>
                <TableHead>현재pH</TableHead>
                <TableHead>상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLots.map((lot) => {
                const itemName =
                  (lot as { itemName?: string }).itemName ??
                  ('item' in lot ? (lot as { item?: { name: string } }).item?.name : '') ??
                  '-';
                const tempOOR = isTempOutOfRange(lot.temperature);
                const phOOR = isPhOutOfRange(lot.phLevel, lot.currentPhase);
                return (
                  <TableRow key={lot.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-brand">
                        {lot.lotNumber}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{itemName}</TableCell>
                    <TableCell>
                      <span
                        className={twMerge(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          PHASE_COLORS[lot.currentPhase] ?? 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {PHASE_LABELS[lot.currentPhase] ?? lot.currentPhase}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {format(new Date(lot.startDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {format(new Date(lot.expectedEndDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell className="text-sm">{lot.batchSizeKg}kg</TableCell>
                    <TableCell>
                      {lot.temperature != null ? (
                        <span
                          className={twMerge(
                            'text-sm font-medium',
                            tempOOR ? 'text-red-600 font-semibold' : 'text-gray-700'
                          )}
                        >
                          {lot.temperature.toFixed(1)}°C
                          {tempOOR && (
                            <AlertTriangle className="inline h-3.5 w-3.5 ml-1 text-red-500" />
                          )}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {lot.phLevel != null ? (
                        <span
                          className={twMerge(
                            'text-sm font-medium',
                            phOOR ? 'text-red-600 font-semibold' : 'text-gray-700'
                          )}
                        >
                          {lot.phLevel.toFixed(1)}
                          {phOOR && (
                            <AlertTriangle className="inline h-3.5 w-3.5 ml-1 text-red-500" />
                          )}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={twMerge(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          STATUS_COLORS[lot.status] ?? 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {STATUS_LABELS[lot.status] ?? lot.status}
                      </span>
                    </TableCell>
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
