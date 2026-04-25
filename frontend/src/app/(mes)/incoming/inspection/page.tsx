'use client';

import { useState } from 'react';
import { Search, X, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import { notify } from '@/stores/useNotificationStore';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import type { InspectionResult } from '@/types';

// TODO: replace with useInspectionList() when API ready

interface MockInspection {
  id: string;
  inspectionId: string;
  lotNumber: string;
  itemName: string;
  inspectorName: string;
  phValue: number;
  salinityValue: number;
  temperatureValue: number;
  appearanceCheck: boolean;
  smellCheck: boolean;
  quantityCheck: boolean;
  result: InspectionResult;
  inspectedAt: string;
}

const mockInspections: MockInspection[] = [
  { id: '1', inspectionId: 'INS-20260424-001', lotNumber: 'KK-20260424-CABBAGE-001', itemName: '배추', inspectorName: '김검사', phValue: 6.8, salinityValue: 2.1, temperatureValue: 4.5, appearanceCheck: true, smellCheck: true, quantityCheck: true, result: 'PASS', inspectedAt: '2026-04-24T09:00:00Z' },
  { id: '2', inspectionId: 'INS-20260424-002', lotNumber: 'KK-20260424-GARLIC-001', itemName: '마늘', inspectorName: '이검사', phValue: 5.2, salinityValue: 3.5, temperatureValue: 5.0, appearanceCheck: true, smellCheck: false, quantityCheck: true, result: 'FAIL', inspectedAt: '2026-04-24T10:00:00Z' },
  { id: '3', inspectionId: 'INS-20260424-003', lotNumber: 'KK-20260424-GINGER-001', itemName: '생강', inspectorName: '박검사', phValue: 5.8, salinityValue: 1.8, temperatureValue: 3.5, appearanceCheck: true, smellCheck: true, quantityCheck: true, result: 'PASS', inspectedAt: '2026-04-24T11:00:00Z' },
  { id: '4', inspectionId: 'INS-20260424-004', lotNumber: 'KK-20260424-CHILI-001', itemName: '고춧가루', inspectorName: '최검사', phValue: 4.5, salinityValue: 2.5, temperatureValue: 4.0, appearanceCheck: true, smellCheck: true, quantityCheck: false, result: 'CONDITIONAL', inspectedAt: '2026-04-24T13:00:00Z' },
  { id: '5', inspectionId: 'INS-20260425-001', lotNumber: 'KK-20260425-CABBAGE-001', itemName: '배추', inspectorName: '김검사', phValue: 7.0, salinityValue: 1.2, temperatureValue: 6.0, appearanceCheck: false, smellCheck: true, quantityCheck: true, result: 'FAIL', inspectedAt: '2026-04-25T09:00:00Z' },
];

const RESULT_OPTIONS = [
  { value: '', label: '전체 결과' },
  { value: 'PASS', label: '합격' },
  { value: 'FAIL', label: '불합격' },
  { value: 'CONDITIONAL', label: '조건부' },
  { value: 'PENDING', label: '대기' },
];

const INCOMING_NUMBER_OPTIONS = [
  { value: '', label: '입고번호 선택' },
  { value: 'RCV-20260424-001', label: 'RCV-20260424-001' },
  { value: 'RCV-20260424-002', label: 'RCV-20260424-002' },
  { value: 'RCV-20260425-001', label: 'RCV-20260425-001' },
];

const JUDGMENT_OPTIONS = [
  { value: '', label: '판정 선택' },
  { value: 'PASS', label: '합격' },
  { value: 'FAIL', label: '불합격' },
  { value: 'CONDITIONAL', label: '조건부' },
];

interface InspectionFormState {
  incomingNumber: string;
  phValue: string;
  salinityValue: string;
  temperatureValue: string;
  appearanceCheck: boolean;
  smellCheck: boolean;
  quantityCheck: boolean;
  judgment: string;
  notes: string;
}

const INITIAL_FORM: InspectionFormState = {
  incomingNumber: '',
  phValue: '',
  salinityValue: '',
  temperatureValue: '',
  appearanceCheck: false,
  smellCheck: false,
  quantityCheck: false,
  judgment: '',
  notes: '',
};

function ResultBadge({ result }: { result: InspectionResult }) {
  const map: Record<InspectionResult, { label: string; variant: 'success' | 'danger' | 'warning' | 'default' }> = {
    PASS: { label: '합격', variant: 'success' },
    FAIL: { label: '불합격', variant: 'danger' },
    CONDITIONAL: { label: '조건부', variant: 'warning' },
    PENDING: { label: '대기', variant: 'default' },
  };
  const config = map[result];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

function CheckMark({ value }: { value: boolean }) {
  return (
    <span className={value ? 'text-green-600 font-bold' : 'text-red-500 font-bold'}>
      {value ? '✓' : '✗'}
    </span>
  );
}

export default function IncomingInspectionPage() {
  const [resultFilter, setResultFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<InspectionFormState>(INITIAL_FORM);

  const handleFormSubmit = () => {
    notify.success('검사 등록 완료', '입고 검사');
    setShowForm(false);
    setForm(INITIAL_FORM);
  };

  const filtered = mockInspections.filter((item) => {
    if (resultFilter && item.result !== resultFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!item.inspectionId.toLowerCase().includes(q) && !item.lotNumber.toLowerCase().includes(q) && !item.itemName.toLowerCase().includes(q)) return false;
    }
    if (startDate && item.inspectedAt < startDate) return false;
    if (endDate && item.inspectedAt > endDate + 'T23:59:59Z') return false;
    return true;
  });

  const totalCount = filtered.length;
  const passCount = filtered.filter((i) => i.result === 'PASS').length;
  const failCount = filtered.filter((i) => i.result === 'FAIL').length;

  const isPhOutOfRange = (ph: number) => ph < 4.2 || ph > 4.8;
  const isSalinityOutOfRange = (sal: number) => sal < 1.5 || sal > 3.0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">입고 검사 결과</h1>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-1.5" />
          검사 등록
        </Button>
      </div>

      {/* 검사 등록 Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">검사 등록</h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                aria-label="닫기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">입고번호</label>
                <Select
                  options={INCOMING_NUMBER_OPTIONS}
                  value={form.incomingNumber}
                  onChange={(e) => setForm((f) => ({ ...f, incomingNumber: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">pH값</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    value={form.phValue}
                    onChange={(e) => setForm((f) => ({ ...f, phValue: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">염도 (%)</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    value={form.salinityValue}
                    onChange={(e) => setForm((f) => ({ ...f, salinityValue: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">온도 (°C)</label>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="0.0"
                    value={form.temperatureValue}
                    onChange={(e) => setForm((f) => ({ ...f, temperatureValue: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">관능검사</label>
                <div className="flex gap-4 pt-1">
                  {[
                    { key: 'appearanceCheck' as const, label: '외관' },
                    { key: 'smellCheck' as const, label: '냄새' },
                    { key: 'quantityCheck' as const, label: '수량' },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form[key]}
                        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                        className="rounded border-gray-300 text-brand focus:ring-brand"
                      />
                      <span className="text-sm text-gray-700">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">판정</label>
                <Select
                  options={JUDGMENT_OPTIONS}
                  value={form.judgment}
                  onChange={(e) => setForm((f) => ({ ...f, judgment: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">비고</label>
                <textarea
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand resize-none"
                  rows={3}
                  placeholder="비고사항 입력"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>취소</Button>
              <Button onClick={handleFormSubmit}>등록</Button>
            </div>
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">전체 검사건수</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{totalCount}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">합격건수</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{passCount}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">불합격건수</p>
            <p className="text-2xl font-bold text-red-500 mt-1">{failCount}건</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-44">
          <Select
            options={RESULT_OPTIONS}
            value={resultFilter}
            onChange={(e) => setResultFilter(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Input
            type="date"
            className="w-40"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="flex items-center text-gray-400 text-sm">~</span>
          <Input
            type="date"
            className="w-40"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="w-64">
          <Input
            placeholder="검사번호, LOT번호, 품목명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Table */}
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>검사번호</TableHead>
              <TableHead>LOT번호</TableHead>
              <TableHead>품목명</TableHead>
              <TableHead>검사자</TableHead>
              <TableHead>pH</TableHead>
              <TableHead>염도(%)</TableHead>
              <TableHead>온도(℃)</TableHead>
              <TableHead>외관✓</TableHead>
              <TableHead>냄새✓</TableHead>
              <TableHead>수량✓</TableHead>
              <TableHead>결과</TableHead>
              <TableHead>검사일시</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={12} className="text-center py-12 text-gray-400">
                  조건에 맞는 검사 결과가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-xs font-medium text-gray-900">
                    {item.inspectionId}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-gray-700">
                    {item.lotNumber}
                  </TableCell>
                  <TableCell className="font-medium">{item.itemName}</TableCell>
                  <TableCell>{item.inspectorName}</TableCell>
                  <TableCell className={twMerge(isPhOutOfRange(item.phValue) ? 'text-red-500 font-semibold' : '')}>
                    {item.phValue.toFixed(1)}
                  </TableCell>
                  <TableCell className={twMerge(isSalinityOutOfRange(item.salinityValue) ? 'text-red-500 font-semibold' : '')}>
                    {item.salinityValue.toFixed(1)}
                  </TableCell>
                  <TableCell>{item.temperatureValue.toFixed(1)}</TableCell>
                  <TableCell><CheckMark value={item.appearanceCheck} /></TableCell>
                  <TableCell><CheckMark value={item.smellCheck} /></TableCell>
                  <TableCell><CheckMark value={item.quantityCheck} /></TableCell>
                  <TableCell>
                    <ResultBadge result={item.result} />
                  </TableCell>
                  <TableCell className="text-xs text-gray-500">
                    {format(new Date(item.inspectedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
