'use client';

import React, { useState } from 'react';
import { Search, ChevronRight, Package, SortAsc, Layers, FlaskConical, Thermometer, Archive, Truck } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Input } from '@/components/ui/input';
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

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface ProcessStage {
  key: string;
  label: string;
  icon: React.ReactNode;
}

interface ProcessHistoryRow {
  id: string;
  lotNumber: string;
  itemName: string;
  currentStage: string;
  saltingDone: string | null;
  mixingDone: string | null;
  fermentingStart: string | null;
  fermentingDone: string | null;
  packagingDone: string | null;
  totalHours: number | null;
  operator: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const PROCESS_STAGES: ProcessStage[] = [
  { key: '원재료입고', label: '원재료입고', icon: <Package className="h-4 w-4" /> },
  { key: '선별', label: '선별', icon: <SortAsc className="h-4 w-4" /> },
  { key: '절임', label: '절임', icon: <Layers className="h-4 w-4" /> },
  { key: '혼합', label: '혼합', icon: <FlaskConical className="h-4 w-4" /> },
  { key: '발효', label: '발효', icon: <Thermometer className="h-4 w-4" /> },
  { key: '포장', label: '포장', icon: <Archive className="h-4 w-4" /> },
  { key: '출하', label: '출하', icon: <Truck className="h-4 w-4" /> },
];

const processCounts: Record<string, number> = {
  원재료입고: 3,
  선별: 2,
  절임: 4,
  혼합: 2,
  발효: 6,
  포장: 3,
  출하: 1,
};

const mockProcessHistory: ProcessHistoryRow[] = [
  {
    id: '1',
    lotNumber: 'KK-20260425-KIMCHI-001',
    itemName: '포기김치(5kg)',
    currentStage: '발효',
    saltingDone: '2026-04-25T06:00:00Z',
    mixingDone: '2026-04-25T09:00:00Z',
    fermentingStart: '2026-04-25T10:00:00Z',
    fermentingDone: null,
    packagingDone: null,
    totalHours: null,
    operator: '박작업자',
  },
  {
    id: '2',
    lotNumber: 'KK-20260424-KIMCHI-001',
    itemName: '포기김치(5kg)',
    currentStage: '출하',
    saltingDone: '2026-04-22T06:00:00Z',
    mixingDone: '2026-04-22T09:00:00Z',
    fermentingStart: '2026-04-22T10:00:00Z',
    fermentingDone: '2026-04-24T10:00:00Z',
    packagingDone: '2026-04-24T14:00:00Z',
    totalHours: 56,
    operator: '이작업자',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function stageIndex(stage: string): number {
  return PROCESS_STAGES.findIndex((s) => s.key === stage);
}

function formatDateTime(dt: string | null): string {
  if (!dt) return '-';
  return format(new Date(dt), 'MM/dd HH:mm', { locale: ko });
}

// ─── Detail timeline ──────────────────────────────────────────────────────────

function LotTimeline({ lot }: { lot: ProcessHistoryRow }) {
  const steps = [
    { label: '절임 완료', time: lot.saltingDone },
    { label: '혼합 완료', time: lot.mixingDone },
    { label: '발효 시작', time: lot.fermentingStart },
    { label: '발효 완료', time: lot.fermentingDone },
    { label: '포장 완료', time: lot.packagingDone },
  ];

  return (
    <div className="mt-3 pl-4 border-l-2 border-brand-200 space-y-2">
      {steps.map((s) => (
        <div key={s.label} className="flex items-center gap-3 text-sm">
          <span
            className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${
              s.time ? 'bg-brand' : 'bg-gray-200'
            }`}
          />
          <span className={`w-24 text-xs font-medium ${s.time ? 'text-gray-700' : 'text-gray-400'}`}>
            {s.label}
          </span>
          <span className="text-xs text-gray-500">{formatDateTime(s.time)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductionProcessPage() {
  const [lotSearch, setLotSearch] = useState('');
  const [expandedLot, setExpandedLot] = useState<string | null>(null);

  const filteredHistory = mockProcessHistory.filter(
    (h) =>
      !lotSearch ||
      h.lotNumber.toLowerCase().includes(lotSearch.toLowerCase()) ||
      h.itemName.includes(lotSearch)
  );

  // Determine which stage has the most LOTs (for highlight)
  const maxCount = Math.max(...Object.values(processCounts));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">공정 흐름</h1>
      </div>

      {/* Process flow diagram */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">현재 공정별 LOT 현황</h2>
        <div className="flex items-stretch gap-0 overflow-x-auto pb-2">
          {PROCESS_STAGES.map((stage, idx) => {
            const count = processCounts[stage.key] ?? 0;
            const isActive = count === maxCount;
            return (
              <div key={stage.key} className="flex items-center">
                <div
                  className={`flex flex-col items-center justify-between rounded-xl border px-4 py-3 min-w-[96px] transition-all ${
                    isActive
                      ? 'ring-2 ring-brand bg-brand-50 border-brand-200'
                      : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`mb-2 p-2 rounded-lg ${
                      isActive ? 'bg-brand text-white' : 'bg-white text-gray-500 border border-gray-200'
                    }`}
                  >
                    {stage.icon}
                  </div>
                  <p className={`text-xs font-medium text-center leading-tight mb-1.5 ${isActive ? 'text-brand' : 'text-gray-600'}`}>
                    {stage.label}
                  </p>
                  <span
                    className={`text-lg font-bold ${
                      count > 0 ? (isActive ? 'text-brand' : 'text-gray-700') : 'text-gray-300'
                    }`}
                  >
                    {count}
                  </span>
                  <span className="text-xs text-gray-400">LOT</span>
                </div>
                {idx < PROCESS_STAGES.length - 1 && (
                  <ChevronRight className="h-5 w-5 text-gray-300 flex-shrink-0 mx-1" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* LOT search + history */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">LOT 공정 이력</h2>
          <div className="w-64">
            <Input
              placeholder="LOT번호 또는 품목명 검색"
              value={lotSearch}
              onChange={(e) => setLotSearch(e.target.value)}
              leftElement={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>LOT번호</TableHead>
                <TableHead>품목명</TableHead>
                <TableHead>현재단계</TableHead>
                <TableHead>절임완료</TableHead>
                <TableHead>혼합완료</TableHead>
                <TableHead>발효완료</TableHead>
                <TableHead>소요시간</TableHead>
                <TableHead>담당자</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredHistory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-gray-400 py-8 text-sm">
                    LOT 이력이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                filteredHistory.map((h) => (
                  <React.Fragment key={h.id}>
                    <TableRow
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() =>
                        setExpandedLot((prev) => (prev === h.id ? null : h.id))
                      }
                    >
                      <TableCell className="font-mono text-xs font-medium text-gray-900">
                        {h.lotNumber}
                      </TableCell>
                      <TableCell className="font-medium">{h.itemName}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            h.currentStage === '출하'
                              ? 'success'
                              : h.currentStage === '발효'
                              ? 'brand'
                              : 'info'
                          }
                          dot
                        >
                          {h.currentStage}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">
                        {formatDateTime(h.saltingDone)}
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">
                        {formatDateTime(h.mixingDone)}
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">
                        {formatDateTime(h.fermentingDone)}
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">
                        {h.totalHours != null ? `${h.totalHours}시간` : '-'}
                      </TableCell>
                      <TableCell>{h.operator}</TableCell>
                      <TableCell>
                        <ChevronRight
                          className={`h-4 w-4 text-gray-400 transition-transform ${
                            expandedLot === h.id ? 'rotate-90' : ''
                          }`}
                        />
                      </TableCell>
                    </TableRow>

                    {expandedLot === h.id && (
                      <TableRow>
                        <TableCell colSpan={9} className="bg-gray-50 px-6 py-3">
                          <p className="text-xs font-semibold text-gray-600 mb-1">
                            공정 타임라인 — {h.lotNumber}
                          </p>
                          <LotTimeline lot={h} />
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
    </div>
  );
}
