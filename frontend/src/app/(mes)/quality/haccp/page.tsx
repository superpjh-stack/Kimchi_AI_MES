'use client';

import { useState } from 'react';
import { CheckCircle, AlertTriangle, XCircle, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useHaccpSummary } from '@/features/quality/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
import type { CcpStatus } from '@/types';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface CcpCard {
  code: string;
  name: string;
  limitMin: number;
  limitMax: number;
  unit: string;
  latestValue: number;
  measuredAt: string;
  status: CcpStatus;
}

interface HaccpRecord {
  id: string;
  ccpName: string;
  measuredAt: string;
  value: number;
  range: string;
  status: CcpStatus;
  inspector: string;
  notes: string | null;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const ccpCards: CcpCard[] = [
  { code: 'CCP-01', name: '절임 염도', limitMin: 2.0, limitMax: 3.0, unit: '%', latestValue: 2.4, measuredAt: '2026-04-25T09:00:00Z', status: 'COMPLIANT' },
  { code: 'CCP-02', name: '발효 온도', limitMin: 2, limitMax: 8, unit: '°C', latestValue: 4.2, measuredAt: '2026-04-25T09:00:00Z', status: 'COMPLIANT' },
  { code: 'CCP-03', name: '발효 pH', limitMin: 4.0, limitMax: 4.8, unit: '', latestValue: 3.8, measuredAt: '2026-04-24T15:00:00Z', status: 'DEVIATION' },
  { code: 'CCP-04', name: '출하 전 위생검사', limitMin: 0, limitMax: 100, unit: 'CFU/g', latestValue: 45, measuredAt: '2026-04-25T08:00:00Z', status: 'COMPLIANT' },
];

const mockHaccpRecords: HaccpRecord[] = [
  { id: '1', ccpName: 'CCP-01 절임염도', measuredAt: '2026-04-25T09:00:00Z', value: 2.4, range: '2.0~3.0%', status: 'COMPLIANT', inspector: '김품질', notes: null },
  { id: '2', ccpName: 'CCP-02 발효온도', measuredAt: '2026-04-25T09:00:00Z', value: 4.2, range: '2~8°C', status: 'COMPLIANT', inspector: '이품질', notes: null },
  { id: '3', ccpName: 'CCP-03 발효pH', measuredAt: '2026-04-24T15:00:00Z', value: 3.8, range: '4.0~4.8', status: 'DEVIATION', inspector: '박품질', notes: 'pH 낮음 - 발효 연장 조치' },
  { id: '4', ccpName: 'CCP-04 출하전위생검사', measuredAt: '2026-04-25T08:00:00Z', value: 45, range: '0~100 CFU/g', status: 'COMPLIANT', inspector: '최품질', notes: null },
  { id: '5', ccpName: 'CCP-01 절임염도', measuredAt: '2026-04-24T09:00:00Z', value: 2.1, range: '2.0~3.0%', status: 'COMPLIANT', inspector: '김품질', notes: null },
  { id: '6', ccpName: 'CCP-02 발효온도', measuredAt: '2026-04-23T20:00:00Z', value: 9.5, range: '2~8°C', status: 'CRITICAL_DEVIATION', inspector: '이품질', notes: '냉각장치 점검 실시, 즉시 수리 완료' },
];

const CCP_OPTIONS = [
  { value: '', label: 'CCP 선택' },
  { value: 'CCP-01', label: 'CCP-01 절임 염도' },
  { value: 'CCP-02', label: 'CCP-02 발효 온도' },
  { value: 'CCP-03', label: 'CCP-03 발효 pH' },
  { value: 'CCP-04', label: 'CCP-04 출하 전 위생검사' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusCardStyle(status: CcpStatus): string {
  switch (status) {
    case 'COMPLIANT': return 'border-green-200 bg-green-50';
    case 'DEVIATION': return 'border-amber-200 bg-amber-50';
    case 'CRITICAL_DEVIATION': return 'border-red-200 bg-red-50';
  }
}

function statusIcon(status: CcpStatus) {
  switch (status) {
    case 'COMPLIANT': return <CheckCircle className="h-5 w-5 text-success" />;
    case 'DEVIATION': return <AlertTriangle className="h-5 w-5 text-warning" />;
    case 'CRITICAL_DEVIATION': return <XCircle className="h-5 w-5 text-danger" />;
  }
}

function statusLabel(status: CcpStatus): string {
  switch (status) {
    case 'COMPLIANT': return '적합';
    case 'DEVIATION': return '이탈';
    case 'CRITICAL_DEVIATION': return '심각이탈';
  }
}

function statusBadgeVariant(status: CcpStatus): 'success' | 'warning' | 'danger' {
  switch (status) {
    case 'COMPLIANT': return 'success';
    case 'DEVIATION': return 'warning';
    case 'CRITICAL_DEVIATION': return 'danger';
  }
}

function rowBgClass(status: CcpStatus): string {
  switch (status) {
    case 'DEVIATION': return 'bg-amber-50';
    case 'CRITICAL_DEVIATION': return 'bg-red-50';
    default: return '';
  }
}

function valueColorClass(value: number, min: number, max: number): string {
  if (value < min || value > max) return 'text-danger font-bold';
  return 'text-success font-bold';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function QualityHaccpPage() {
  // Form state
  const [formCcp, setFormCcp] = useState('');
  const [formValue, setFormValue] = useState('');
  const [formInspector, setFormInspector] = useState('');
  const [formDateTime, setFormDateTime] = useState(
    new Date().toISOString().slice(0, 16)
  );
  const [formNotes, setFormNotes] = useState('');

  const { data: apiData, isError } = useHaccpSummary();
  const useMock = isError || !apiData;

  const handleFormSubmit = () => {
    // In production: call createInspection mutation with HACCP type
    setFormCcp('');
    setFormValue('');
    setFormInspector('');
    setFormDateTime(new Date().toISOString().slice(0, 16));
    setFormNotes('');
  };

  // Determine if notes field is required (deviation detected from form value)
  const selectedCcp = ccpCards.find((c) => c.code === formCcp);
  const parsedValue = parseFloat(formValue);
  const isDeviation =
    selectedCcp &&
    !isNaN(parsedValue) &&
    (parsedValue < selectedCcp.limitMin || parsedValue > selectedCcp.limitMax);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="h-6 w-6 text-brand" />
            <h1 className="text-2xl font-bold text-gray-900">HACCP 중요관리점(CCP) 관리</h1>
          </div>
          <p className="text-sm text-gray-500 ml-8">식품안전 임계치 모니터링</p>
        </div>
      </div>

      {/* CCP status cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {ccpCards.map((ccp) => (
          <div
            key={ccp.code}
            className={`rounded-xl border-2 p-5 ${statusCardStyle(ccp.status)}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                {ccp.code}
              </span>
              {statusIcon(ccp.status)}
            </div>
            <h3 className="text-sm font-semibold text-gray-800 mb-3">{ccp.name}</h3>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-0.5">최근 측정값</p>
                <p
                  className={`text-3xl font-bold ${valueColorClass(
                    ccp.latestValue,
                    ccp.limitMin,
                    ccp.limitMax
                  )}`}
                >
                  {ccp.latestValue}
                  <span className="text-base font-medium ml-0.5">{ccp.unit}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 mb-0.5">임계치</p>
                <p className="text-sm font-medium text-gray-700">
                  {ccp.limitMin} ~ {ccp.limitMax}{ccp.unit}
                </p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-200/60 flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {format(new Date(ccp.measuredAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
              </span>
              <Badge variant={statusBadgeVariant(ccp.status)} dot>
                {statusLabel(ccp.status)}
              </Badge>
            </div>
          </div>
        ))}
      </div>

      {/* CCP record form */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">CCP 점검 기록 등록</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">CCP 선택</label>
            <Select
              options={CCP_OPTIONS}
              value={formCcp}
              onChange={(e) => setFormCcp(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              측정값
              {selectedCcp && (
                <span className="ml-1 text-gray-400 font-normal">
                  (임계치: {selectedCcp.limitMin} ~ {selectedCcp.limitMax}{selectedCcp.unit})
                </span>
              )}
            </label>
            <Input
              type="number"
              step="0.1"
              placeholder="측정값 입력"
              value={formValue}
              onChange={(e) => setFormValue(e.target.value)}
              className={isDeviation ? 'border-danger focus:ring-danger' : ''}
            />
            {isDeviation && (
              <p className="mt-1 text-xs text-danger flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                임계치 이탈 — 조치사항 입력 필수
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">측정자</label>
            <Input
              placeholder="측정자 이름"
              value={formInspector}
              onChange={(e) => setFormInspector(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">측정일시</label>
            <Input
              type="datetime-local"
              value={formDateTime}
              onChange={(e) => setFormDateTime(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            조치사항
            {isDeviation && <span className="ml-1 text-danger">*</span>}
          </label>
          <textarea
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 resize-none ${
              isDeviation ? 'border-amber-300 focus:ring-warning' : 'border-gray-300 focus:ring-brand'
            }`}
            rows={3}
            placeholder={isDeviation ? '이탈 발생 — 조치사항을 반드시 입력해주세요' : '조치사항 입력 (이탈 시 필수)'}
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
          />
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleFormSubmit}
            disabled={isDeviation && !formNotes.trim()}
          >
            점검 기록
          </Button>
        </div>
      </div>

      {/* HACCP history table */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
        <h2 className="text-base font-semibold text-gray-900">CCP 점검 이력</h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>CCP명</TableHead>
                <TableHead>측정일시</TableHead>
                <TableHead>측정값</TableHead>
                <TableHead>임계치</TableHead>
                <TableHead>적합여부</TableHead>
                <TableHead>측정자</TableHead>
                <TableHead>조치사항</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockHaccpRecords.map((r) => (
                <TableRow key={r.id} className={rowBgClass(r.status)}>
                  <TableCell className="font-medium text-sm">{r.ccpName}</TableCell>
                  <TableCell className="text-xs text-gray-600">
                    {format(new Date(r.measuredAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        r.status !== 'COMPLIANT'
                          ? 'font-bold text-danger'
                          : 'font-medium text-success'
                      }
                    >
                      {r.value}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-gray-500">{r.range}</TableCell>
                  <TableCell>
                    <Badge variant={statusBadgeVariant(r.status)} dot>
                      {statusLabel(r.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>{r.inspector}</TableCell>
                  <TableCell className="text-xs text-gray-600 max-w-xs">
                    {r.notes ?? (
                      <span className="text-gray-300">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
    </div>
  );
}
