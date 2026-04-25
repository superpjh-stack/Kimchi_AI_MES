'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, FlaskConical, Search } from 'lucide-react';
import { format } from 'date-fns';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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
    notes: '3호 발효조 배치, 정상 발효 진행 중',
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
    notes: '절임 단계 진행 중',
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
    notes: '정상 완료, 출하 대기 중',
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
    notes: '양념 혼합 진행 중',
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
    notes: '대형 배치, 모니터링 강화',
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
    notes: 'pH 이상으로 폐기 처리',
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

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

const PHASES_ORDER = ['SALTING', 'MIXING', 'FERMENTING', 'COMPLETED'];

// ─── Sub-components ───────────────────────────────────────────────────────────

function PhaseTimeline({ currentPhase }: { currentPhase: string }) {
  return (
    <div className="flex items-center">
      {PHASES_ORDER.map((phase, idx) => {
        const currentIdx = PHASES_ORDER.indexOf(currentPhase);
        const isActive = phase === currentPhase;
        const isDone = currentIdx > idx;
        return (
          <div key={phase} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={twMerge(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2',
                  isActive
                    ? 'bg-brand border-brand text-white'
                    : isDone
                    ? 'bg-green-500 border-green-500 text-white'
                    : 'bg-gray-100 border-gray-200 text-gray-400'
                )}
              >
                {isDone ? '✓' : idx + 1}
              </div>
              <span
                className={twMerge(
                  'text-xs mt-1 whitespace-nowrap',
                  isActive
                    ? 'text-brand font-semibold'
                    : isDone
                    ? 'text-green-600'
                    : 'text-gray-400'
                )}
              >
                {PHASE_LABELS[phase]}
              </span>
            </div>
            {idx < PHASES_ORDER.length - 1 && (
              <div
                className={twMerge('w-8 h-0.5 mb-5', isDone ? 'bg-green-400' : 'bg-gray-200')}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function QualityIndicator({
  label,
  value,
  unit,
  isOk,
  range,
}: {
  label: string;
  value: number | null | undefined;
  unit: string;
  isOk: boolean;
  range: string;
}) {
  return (
    <div className="flex flex-col items-center p-3 bg-gray-50 rounded-lg">
      <span className="text-xs text-gray-500 mb-1">{label}</span>
      {value != null ? (
        <>
          <span
            className={twMerge(
              'text-lg font-bold',
              isOk ? 'text-gray-800' : 'text-red-600'
            )}
          >
            {value.toFixed(1)}
            <span className="text-sm font-normal ml-0.5">{unit}</span>
          </span>
          <span
            className={twMerge('text-xs mt-0.5', isOk ? 'text-green-600' : 'text-red-500')}
          >
            {isOk ? '정상' : '이상'} ({range})
          </span>
        </>
      ) : (
        <span className="text-gray-400 text-sm">-</span>
      )}
    </div>
  );
}

// ─── Page Component ───────────────────────────────────────────────────────────

export default function FermentationLotPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);

  const { isLoading } = useFermentationLotList({
    status: statusFilter || undefined,
    search: search || undefined,
  });

  const filteredLots = mockFermentationLots.filter((lot) => {
    const matchStatus = !statusFilter || lot.status === statusFilter;
    const matchSearch =
      !search ||
      lot.lotNumber.toLowerCase().includes(search.toLowerCase()) ||
      lot.itemName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">발효 LOT 이력</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          발효 LOT별 상세 이력 및 품질 지표 조회
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-60">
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
        <Button variant="outline" className="h-11">
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={6} cols={8} />
      ) : filteredLots.length === 0 ? (
        <EmptyState
          title="발효 LOT 이력이 없습니다"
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
                <TableHead>상태</TableHead>
                <TableHead>상세</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLots.map((lot) => (
                <>
                  <TableRow key={lot.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-brand">
                        {lot.lotNumber}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{lot.itemName}</TableCell>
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
                      <span
                        className={twMerge(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          STATUS_COLORS[lot.status] ?? 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {STATUS_LABELS[lot.status] ?? lot.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setSelectedLotId(selectedLotId === lot.id ? null : lot.id)
                        }
                      >
                        {selectedLotId === lot.id ? (
                          <ChevronUp className="h-4 w-4 mr-1" />
                        ) : (
                          <ChevronDown className="h-4 w-4 mr-1" />
                        )}
                        상세
                      </Button>
                    </TableCell>
                  </TableRow>

                  {/* Expanded Detail Panel */}
                  {selectedLotId === lot.id && (
                    <TableRow key={`${lot.id}-detail`}>
                      <TableCell colSpan={8} className="p-0 bg-gray-50">
                        <div className="p-5">
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            {/* LOT 기본정보 */}
                            <Card>
                              <CardHeader>
                                <CardTitle className="text-sm flex items-center gap-2">
                                  <FlaskConical className="h-4 w-4 text-brand" />
                                  LOT 기본정보
                                </CardTitle>
                              </CardHeader>
                              <CardContent className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-gray-500">LOT번호</span>
                                  <span className="font-mono text-xs font-semibold text-brand">
                                    {lot.lotNumber}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-500">품목</span>
                                  <span className="font-medium">{lot.itemName}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-500">배치량</span>
                                  <span className="font-medium">{lot.batchSizeKg}kg</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-500">시작일</span>
                                  <span>
                                    {format(new Date(lot.startDate), 'yyyy.MM.dd', {
                                      locale: ko,
                                    })}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-gray-500">예상완료</span>
                                  <span>
                                    {format(new Date(lot.expectedEndDate), 'yyyy.MM.dd', {
                                      locale: ko,
                                    })}
                                  </span>
                                </div>
                                {lot.notes && (
                                  <div className="pt-2 border-t border-gray-100">
                                    <span className="text-gray-500 block mb-1 text-xs">비고</span>
                                    <span className="text-gray-700">{lot.notes}</span>
                                  </div>
                                )}
                              </CardContent>
                            </Card>

                            {/* 품질 지표 */}
                            <Card>
                              <CardHeader>
                                <CardTitle className="text-sm">품질 지표</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="grid grid-cols-3 gap-2">
                                  <QualityIndicator
                                    label="온도"
                                    value={lot.temperature}
                                    unit="°C"
                                    isOk={
                                      lot.temperature == null ||
                                      (lot.temperature >= 0 && lot.temperature <= 10)
                                    }
                                    range="0~10°C"
                                  />
                                  <QualityIndicator
                                    label="pH"
                                    value={lot.phLevel}
                                    unit=""
                                    isOk={
                                      lot.phLevel == null ||
                                      lot.currentPhase !== 'FERMENTING' ||
                                      (lot.phLevel >= 4.2 && lot.phLevel <= 4.8)
                                    }
                                    range="4.2~4.8"
                                  />
                                  <QualityIndicator
                                    label="염도"
                                    value={lot.salinityLevel}
                                    unit="%"
                                    isOk={
                                      lot.salinityLevel == null ||
                                      (lot.salinityLevel >= 1.5 && lot.salinityLevel <= 3.0)
                                    }
                                    range="1.5~3.0%"
                                  />
                                </div>
                              </CardContent>
                            </Card>

                            {/* Phase Timeline */}
                            <Card>
                              <CardHeader>
                                <CardTitle className="text-sm">발효 단계</CardTitle>
                              </CardHeader>
                              <CardContent className="flex items-center justify-center pt-2">
                                <PhaseTimeline currentPhase={lot.currentPhase} />
                              </CardContent>
                            </Card>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
