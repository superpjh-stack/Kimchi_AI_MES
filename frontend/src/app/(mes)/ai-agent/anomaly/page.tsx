'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useAnomalyList, useAcknowledgeAnomaly } from '@/features/ai-agent/api';
import { notify } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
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
import { SkeletonTable } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/empty-state';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface MockAnomaly {
  id: string;
  detectedAt: string;
  equipmentName: string;
  sensorType: string;
  detectedValue: number;
  threshold: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  processingTimeMin: number | null;
}

const mockAnomalies: MockAnomaly[] = [
  { id: '1', detectedAt: '2026-04-25T11:30:00Z', equipmentName: '발효탱크-01', sensorType: '온도', detectedValue: 12.5, threshold: 10.0, severity: 'HIGH', status: 'OPEN', processingTimeMin: null },
  { id: '2', detectedAt: '2026-04-25T10:00:00Z', equipmentName: '냉장고-01', sensorType: 'pH', detectedValue: 3.8, threshold: 4.2, severity: 'CRITICAL', status: 'ACKNOWLEDGED', processingTimeMin: 45 },
  { id: '3', detectedAt: '2026-04-25T08:30:00Z', equipmentName: '발효탱크-02', sensorType: '염도', detectedValue: 4.2, threshold: 3.0, severity: 'MEDIUM', status: 'RESOLVED', processingTimeMin: 120 },
  { id: '4', detectedAt: '2026-04-24T23:00:00Z', equipmentName: '포장기-01', sensorType: '압력', detectedValue: 15.2, threshold: 12.0, severity: 'LOW', status: 'RESOLVED', processingTimeMin: 30 },
  { id: '5', detectedAt: '2026-04-24T20:00:00Z', equipmentName: '절임탱크-01', sensorType: '온도', detectedValue: 18.0, threshold: 10.0, severity: 'CRITICAL', status: 'OPEN', processingTimeMin: null },
];

const hourlyChartData = [
  { hour: '00시', count: 0 },
  { hour: '02시', count: 1 },
  { hour: '04시', count: 0 },
  { hour: '06시', count: 0 },
  { hour: '08시', count: 1 },
  { hour: '10시', count: 2 },
  { hour: '12시', count: 1 },
  { hour: '14시', count: 0 },
  { hour: '16시', count: 0 },
  { hour: '18시', count: 0 },
  { hour: '20시', count: 1 },
  { hour: '22시', count: 1 },
];

const SEVERITY_OPTIONS = [
  { value: '', label: '전체 심각도' },
  { value: 'LOW', label: 'LOW' },
  { value: 'MEDIUM', label: 'MEDIUM' },
  { value: 'HIGH', label: 'HIGH' },
  { value: 'CRITICAL', label: 'CRITICAL' },
];

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'OPEN', label: '미처리' },
  { value: 'ACKNOWLEDGED', label: '확인중' },
  { value: 'RESOLVED', label: '해결' },
];

function getSeverityBadge(severity: MockAnomaly['severity']) {
  switch (severity) {
    case 'LOW':
      return <Badge variant="default">LOW</Badge>;
    case 'MEDIUM':
      return <Badge variant="warning">MEDIUM</Badge>;
    case 'HIGH':
      return <Badge variant="danger">HIGH</Badge>;
    case 'CRITICAL':
      return <Badge variant="danger" className="font-bold animate-pulse">CRITICAL</Badge>;
  }
}

function getStatusBadge(status: MockAnomaly['status']) {
  switch (status) {
    case 'OPEN':
      return <Badge variant="danger" dot>미처리</Badge>;
    case 'ACKNOWLEDGED':
      return <Badge variant="warning" dot>확인중</Badge>;
    case 'RESOLVED':
      return <Badge variant="success" dot>해결</Badge>;
  }
}

export default function AiAgentAnomalyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [equipmentSearch, setEquipmentSearch] = useState('');
  const severityFilter = searchParams.get('severity') ?? '';
  const statusFilter = searchParams.get('status') ?? '';

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (v) params.set(k, v);
        else params.delete(k);
      });
      router.push(`?${params.toString()}`);
    },
    [searchParams, router]
  );

  const { data, isLoading } = useAnomalyList({
    severity: (severityFilter as MockAnomaly['severity']) || undefined,
    status: (statusFilter as MockAnomaly['status']) || undefined,
  });

  const { mutateAsync: acknowledgeAnomaly } = useAcknowledgeAnomaly();

  const anomalies: MockAnomaly[] = data?.data?.length
    ? data.data.map((a) => ({
        id: a.id,
        detectedAt: a.detectedAt,
        equipmentName: a.equipment?.name ?? '-',
        sensorType: a.sensorType,
        detectedValue: a.detectedValue,
        threshold: a.threshold,
        severity: a.severity as MockAnomaly['severity'],
        status: (a.status === 'DETECTED' ? 'OPEN' : a.status) as MockAnomaly['status'],
        processingTimeMin: a.acknowledgedAt
          ? Math.round((new Date(a.acknowledgedAt).getTime() - new Date(a.detectedAt).getTime()) / 60000)
          : null,
      }))
    : mockAnomalies;

  const filtered = anomalies.filter((a) => {
    const matchSeverity = !severityFilter || a.severity === severityFilter;
    const matchStatus = !statusFilter || a.status === statusFilter;
    const matchEquipment = !equipmentSearch || a.equipmentName.includes(equipmentSearch);
    return matchSeverity && matchStatus && matchEquipment;
  });

  const todayCount = filtered.length;
  const criticalCount = filtered.filter((a) => a.severity === 'CRITICAL').length;
  const acknowledgedCount = filtered.filter((a) => a.status === 'ACKNOWLEDGED').length;
  const resolvedCount = filtered.filter((a) => a.status === 'RESOLVED').length;

  const handleAcknowledge = async (id: string, equipmentName: string) => {
    try {
      await acknowledgeAnomaly(id);
      notify.success(`${equipmentName} 이상 징후를 확인 처리했습니다.`, '이상 확인');
    } catch {
      notify.error(`${equipmentName} 확인 처리 중 오류가 발생했습니다.`, '처리 실패');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">AI 이상감지 모니터</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            실시간 LIVE
          </span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">오늘 감지 건수</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{todayCount}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">심각(CRITICAL)</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{criticalCount}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">확인중</p>
            <p className="mt-1 text-2xl font-bold text-amber-500">{acknowledgedCount}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">해결</p>
            <p className="mt-1 text-2xl font-bold text-green-600">{resolvedCount}건</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-40">
          <Select
            options={SEVERITY_OPTIONS}
            value={severityFilter}
            onChange={(e) => updateParams({ severity: e.target.value })}
          />
        </div>
        <div className="w-40">
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => updateParams({ status: e.target.value })}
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
        <div className="w-52">
          <Input
            placeholder="설비명 검색"
            value={equipmentSearch}
            onChange={(e) => setEquipmentSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={5} cols={9} />
      ) : filtered.length === 0 ? (
        <EmptyState title="이상감지 내역이 없습니다" description="조건에 맞는 이상감지 내역이 없습니다." />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>감지시간</TableHead>
                <TableHead>설비명</TableHead>
                <TableHead>센서유형</TableHead>
                <TableHead>감지값</TableHead>
                <TableHead>임계값</TableHead>
                <TableHead>심각도</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>처리시간</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((anomaly) => (
                <TableRow
                  key={anomaly.id}
                  className={anomaly.severity === 'CRITICAL' ? 'bg-red-50' : ''}
                >
                  <TableCell className="text-xs">
                    {format(new Date(anomaly.detectedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                  </TableCell>
                  <TableCell className="font-medium">{anomaly.equipmentName}</TableCell>
                  <TableCell>{anomaly.sensorType}</TableCell>
                  <TableCell className="font-medium text-red-600">
                    {anomaly.detectedValue}
                  </TableCell>
                  <TableCell className="text-gray-500">{anomaly.threshold}</TableCell>
                  <TableCell>{getSeverityBadge(anomaly.severity)}</TableCell>
                  <TableCell>{getStatusBadge(anomaly.status)}</TableCell>
                  <TableCell>
                    {anomaly.processingTimeMin != null ? `${anomaly.processingTimeMin}분` : '-'}
                  </TableCell>
                  <TableCell>
                    {anomaly.status === 'OPEN' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAcknowledge(anomaly.id, anomaly.equipmentName)}
                      >
                        확인
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Hourly trend chart */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">시간대별 이상감지 건수 (최근 24h)</h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={hourlyChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip formatter={(v: number) => [`${v}건`, '감지건수']} />
              <Area
                type="monotone"
                dataKey="count"
                name="감지건수"
                stroke="#ef4444"
                fill="#fee2e2"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
