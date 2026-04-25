'use client';

import { useState } from 'react';
import { Plus, X, CalendarClock } from 'lucide-react';
import { format, addDays, startOfWeek, endOfWeek, isWithinInterval, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import { useFermentationSchedule, useCreateFermentationLot } from '@/features/fermentation/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { SkeletonTable } from '@/components/ui/loading';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const TODAY = '2026-04-25';
const GANTT_START = '2026-04-19'; // 14-day view starts a week before today
const GANTT_DAYS = 14;

const mockScheduleLots = [
  {
    id: '1',
    lotNumber: 'FERM-20260425-001',
    itemName: '포기김치(5kg)',
    startDate: '2026-04-23',
    expectedEndDate: '2026-04-26',
    batchSizeKg: 500,
    currentPhase: 'FERMENTING',
    operator: '박발효',
    status: 'ACTIVE',
  },
  {
    id: '2',
    lotNumber: 'FERM-20260425-002',
    itemName: '깍두기(3kg)',
    startDate: '2026-04-25',
    expectedEndDate: '2026-04-28',
    batchSizeKg: 300,
    currentPhase: 'SALTING',
    operator: '이발효',
    status: 'ACTIVE',
  },
  {
    id: '3',
    lotNumber: 'FERM-20260424-001',
    itemName: '열무김치(2kg)',
    startDate: '2026-04-21',
    expectedEndDate: '2026-04-24',
    batchSizeKg: 200,
    currentPhase: 'COMPLETED',
    operator: '김발효',
    status: 'COMPLETED',
  },
  {
    id: '4',
    lotNumber: 'FERM-20260425-003',
    itemName: '총각김치(5kg)',
    startDate: '2026-04-25',
    expectedEndDate: '2026-04-27',
    batchSizeKg: 400,
    currentPhase: 'MIXING',
    operator: '박발효',
    status: 'ACTIVE',
  },
  {
    id: '5',
    lotNumber: 'FERM-20260424-002',
    itemName: '포기김치(5kg)',
    startDate: '2026-04-22',
    expectedEndDate: '2026-04-25',
    batchSizeKg: 600,
    currentPhase: 'FERMENTING',
    operator: '이발효',
    status: 'ACTIVE',
  },
  {
    id: '6',
    lotNumber: 'FERM-20260423-001',
    itemName: '깍두기(3kg)',
    startDate: '2026-04-20',
    expectedEndDate: '2026-04-23',
    batchSizeKg: 250,
    currentPhase: 'FAILED',
    operator: '김발효',
    status: 'FAILED',
  },
];

const ITEM_OPTIONS = [
  { value: '', label: '품목 선택' },
  { value: 'item-poggi', label: '포기김치(5kg)' },
  { value: 'item-kkakdugi', label: '깍두기(3kg)' },
  { value: 'item-yeolmu', label: '열무김치(2kg)' },
  { value: 'item-chonggak', label: '총각김치(5kg)' },
];

const OPERATOR_OPTIONS = [
  { value: '', label: '담당자 선택' },
  { value: '박발효', label: '박발효' },
  { value: '이발효', label: '이발효' },
  { value: '김발효', label: '김발효' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const PHASE_LABELS: Record<string, string> = {
  SALTING: '절임',
  MIXING: '혼합',
  FERMENTING: '발효',
  COMPLETED: '완료',
  FAILED: '실패',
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

const GANTT_COLORS: Record<string, string> = {
  ACTIVE: 'bg-brand',
  COMPLETED: 'bg-green-500',
  FAILED: 'bg-red-400',
  PAUSED: 'bg-gray-400',
};

function calcGanttBarStyle(
  startDate: string,
  endDate: string,
  ganttStart: string,
  totalDays: number
): { left: string; width: string } {
  const ganttStartMs = parseISO(ganttStart).getTime();
  const startMs = parseISO(startDate).getTime();
  const endMs = parseISO(endDate).getTime();
  const dayMs = 86400000;

  const leftDays = Math.max(0, (startMs - ganttStartMs) / dayMs);
  const widthDays = Math.min(
    totalDays - leftDays,
    Math.max(1, (endMs - startMs) / dayMs + 1)
  );

  return {
    left: `${(leftDays / totalDays) * 100}%`,
    width: `${(widthDays / totalDays) * 100}%`,
  };
}

// ─── Gantt Header ─────────────────────────────────────────────────────────────

function GanttHeader({ ganttStart, totalDays }: { ganttStart: string; totalDays: number }) {
  return (
    <div className="flex border-b border-gray-200 bg-gray-50 rounded-t-lg">
      <div className="w-40 shrink-0 p-2 text-xs font-semibold text-gray-500 border-r border-gray-200">
        LOT번호
      </div>
      <div className="flex-1 relative flex">
        {Array.from({ length: totalDays }, (_, i) => {
          const date = addDays(parseISO(ganttStart), i);
          const isToday2 = format(date, 'yyyy-MM-dd') === TODAY;
          return (
            <div
              key={i}
              className={twMerge(
                'flex-1 text-center text-xs py-2 border-r border-gray-100',
                isToday2 ? 'bg-brand-50 font-bold text-brand' : 'text-gray-500'
              )}
            >
              {format(date, 'M/d')}
              {isToday2 && <span className="block text-xs leading-none">(오늘)</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Gantt Row ─────────────────────────────────────────────────────────────────

function GanttRow({
  lot,
  ganttStart,
  totalDays,
}: {
  lot: (typeof mockScheduleLots)[number];
  ganttStart: string;
  totalDays: number;
}) {
  const bar = calcGanttBarStyle(lot.startDate, lot.expectedEndDate, ganttStart, totalDays);
  const todayOffset = `${((parseISO(TODAY).getTime() - parseISO(ganttStart).getTime()) / 86400000 / totalDays) * 100}%`;

  return (
    <div className="flex border-b border-gray-100 hover:bg-gray-50 group">
      <div className="w-40 shrink-0 p-2 border-r border-gray-100">
        <p className="font-mono text-xs text-brand font-semibold truncate">{lot.lotNumber}</p>
        <p className="text-xs text-gray-500 truncate">{lot.itemName}</p>
      </div>
      <div className="flex-1 relative py-2.5 px-0">
        {/* Today marker */}
        <div
          className="absolute top-0 bottom-0 w-px bg-red-400 z-10"
          style={{ left: todayOffset }}
        />
        {/* Bar */}
        <div
          className={twMerge(
            'absolute h-5 rounded flex items-center px-1.5 text-white text-xs font-medium top-1/2 -translate-y-1/2 z-0',
            GANTT_COLORS[lot.status] ?? 'bg-gray-400'
          )}
          style={bar}
          title={`${lot.lotNumber}: ${lot.startDate} ~ ${lot.expectedEndDate}`}
        >
          <span className="truncate">{PHASE_LABELS[lot.currentPhase]}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Register Form ────────────────────────────────────────────────────────────

interface FormState {
  itemId: string;
  startDate: string;
  expectedEndDate: string;
  batchSizeKg: string;
  operator: string;
  notes: string;
}

const EMPTY_FORM: FormState = {
  itemId: '',
  startDate: '',
  expectedEndDate: '',
  batchSizeKg: '',
  operator: '',
  notes: '',
};

function RegisterForm({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const { mutate: createLot, isPending } = useCreateFermentationLot();

  const handleChange = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.itemId || !form.startDate || !form.expectedEndDate || !form.batchSizeKg) return;
    createLot(
      {
        itemId: form.itemId,
        startDate: form.startDate,
        expectedEndDate: form.expectedEndDate,
        batchSizeKg: Number(form.batchSizeKg),
        notes: form.notes || undefined,
      },
      { onSuccess: onClose, onError: onClose }
    );
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">발효 일정 등록</h3>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">품목 *</label>
          <Select options={ITEM_OPTIONS} value={form.itemId} onChange={handleChange('itemId')} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">시작일 *</label>
          <Input type="date" value={form.startDate} onChange={handleChange('startDate')} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">예상완료일 *</label>
          <Input
            type="date"
            value={form.expectedEndDate}
            onChange={handleChange('expectedEndDate')}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">배치량(kg) *</label>
          <Input
            type="number"
            placeholder="예: 500"
            min={1}
            value={form.batchSizeKg}
            onChange={handleChange('batchSizeKg')}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">담당자</label>
          <Select
            options={OPERATOR_OPTIONS}
            value={form.operator}
            onChange={handleChange('operator')}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">특이사항</label>
          <Input
            placeholder="특이사항 입력"
            value={form.notes}
            onChange={handleChange('notes')}
          />
        </div>
        <div className="md:col-span-3 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? '등록 중...' : '일정 등록'}
          </Button>
        </div>
      </form>
    </div>
  );
}

// ─── Page Component ───────────────────────────────────────────────────────────

export default function FermentationSchedulePage() {
  const [showForm, setShowForm] = useState(false);

  const { isLoading } = useFermentationSchedule();

  // Use mock data always as fallback
  const lots = mockScheduleLots;

  // Summary counts
  const activeLots = lots.filter((l) => l.status === 'ACTIVE').length;
  const thisWeekEnd = lots.filter((l) => {
    try {
      const endDate = parseISO(l.expectedEndDate);
      const now = parseISO(TODAY);
      return isWithinInterval(endDate, {
        start: startOfWeek(now, { locale: ko }),
        end: endOfWeek(now, { locale: ko }),
      });
    } catch {
      return false;
    }
  }).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">발효 일정 관리</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {format(parseISO(TODAY), 'yyyy년 MM월 dd일 기준', { locale: ko })} | 14일 일정 현황
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setShowForm((v) => !v)}
        >
          일정 등록
        </Button>
      </div>

      {/* Inline Register Form */}
      {showForm && <RegisterForm onClose={() => setShowForm(false)} />}

      {/* Section 1: Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <CalendarClock className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-blue-600 font-medium">진행중</p>
            <p className="text-2xl font-bold text-blue-700">{activeLots}건</p>
          </div>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-gray-200 rounded-lg">
            <CalendarClock className="h-5 w-5 text-gray-500" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">예정</p>
            <p className="text-2xl font-bold text-gray-700">0건</p>
          </div>
        </div>
        <div className="bg-amber-50 rounded-xl p-4 flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg">
            <CalendarClock className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xs text-amber-600 font-medium">이번주 완료예정</p>
            <p className="text-2xl font-bold text-amber-700">{thisWeekEnd}건</p>
          </div>
        </div>
      </div>

      {/* Section 2: Gantt Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Gantt 일정 (14일)
            <span className="text-xs font-normal text-gray-400 ml-1">
              {format(parseISO(GANTT_START), 'MM.dd', { locale: ko })} ~{' '}
              {format(addDays(parseISO(GANTT_START), GANTT_DAYS - 1), 'MM.dd', { locale: ko })}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <div className="min-w-[640px]">
            <GanttHeader ganttStart={GANTT_START} totalDays={GANTT_DAYS} />
            {lots.map((lot) => (
              <GanttRow
                key={lot.id}
                lot={lot}
                ganttStart={GANTT_START}
                totalDays={GANTT_DAYS}
              />
            ))}
          </div>
          <div className="flex items-center gap-4 p-3 border-t border-gray-100 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-brand inline-block" /> 진행중
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-green-500 inline-block" /> 완료
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-red-400 inline-block" /> 실패
            </span>
            <span className="flex items-center gap-1">
              <span className="w-px h-4 bg-red-400 inline-block" /> 오늘
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Schedule Table */}
      <div>
        <h2 className="text-base font-semibold text-gray-700 mb-3">일정 목록</h2>
        {isLoading ? (
          <SkeletonTable rows={6} cols={8} />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>발효LOT번호</TableHead>
                  <TableHead>품목명</TableHead>
                  <TableHead>시작일</TableHead>
                  <TableHead>예상완료일</TableHead>
                  <TableHead>배치량(kg)</TableHead>
                  <TableHead>현재단계</TableHead>
                  <TableHead>담당자</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lots.map((lot) => (
                  <TableRow key={lot.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-brand">
                        {lot.lotNumber}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-sm">{lot.itemName}</TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {format(parseISO(lot.startDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {format(parseISO(lot.expectedEndDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell className="text-sm">{lot.batchSizeKg}kg</TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-700">
                        {PHASE_LABELS[lot.currentPhase] ?? lot.currentPhase}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{lot.operator}</TableCell>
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
                      {lot.status === 'ACTIVE' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            if (confirm(`${lot.lotNumber} 일정을 취소하시겠습니까?`)) {
                              // Mutation would go here
                            }
                          }}
                        >
                          취소
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </div>
    </div>
  );
}
