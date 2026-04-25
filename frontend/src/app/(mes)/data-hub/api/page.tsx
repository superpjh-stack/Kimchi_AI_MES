'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { RefreshCw, Settings, ArrowRight, ArrowLeft, Activity } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { notify } from '@/stores/useNotificationStore';

type IntegrationStatus = 'CONNECTED' | 'ERROR' | 'PENDING' | 'DISABLED';

interface IntegrationSystem {
  id: string;
  name: string;
  type: string;
  endpoint: string;
  status: IntegrationStatus;
  lastSync: string;
  syncInterval: string;
  note?: string;
}

interface SyncHistoryRecord {
  id: string;
  time: string;
  system: string;
  direction: 'IN' | 'OUT';
  count: number;
  durationMs: number;
  result: 'SUCCESS' | 'FAILURE';
}

const integrations: IntegrationSystem[] = [
  { id: '1', name: 'ERP 연동', type: 'SAP B1', endpoint: 'erp.internal:8080', status: 'CONNECTED', lastSync: '2분 전', syncInterval: '5분', note: 'SAP B1' },
  { id: '2', name: 'IoT 게이트웨이', type: 'Modbus TCP', endpoint: '192.168.1.100:502', status: 'CONNECTED', lastSync: '30초 전', syncInterval: '1분', note: 'Modbus TCP' },
  { id: '3', name: 'InfluxDB', type: 'Time-Series DB', endpoint: 'localhost:8086', status: 'CONNECTED', lastSync: '실시간', syncInterval: '실시간', note: 'v2.7' },
  { id: '4', name: 'AI 서비스', type: 'FastAPI', endpoint: 'localhost:8000', status: 'CONNECTED', lastSync: '1분 전', syncInterval: '요청시', note: 'FastAPI :8000' },
  { id: '5', name: '기상청 API', type: 'REST API', endpoint: 'api.weather.go.kr', status: 'ERROR', lastSync: '2시간 전', syncInterval: '30분', note: '인증 만료' },
  { id: '6', name: 'SMS 알림', type: 'SMS Gateway', endpoint: '-', status: 'PENDING', lastSync: '-', syncInterval: '-', note: '설정 필요' },
];

const syncHistory: SyncHistoryRecord[] = [
  { id: '1', time: '2026-04-25T11:55:00Z', system: 'IoT 게이트웨이', direction: 'IN', count: 48, durationMs: 12, result: 'SUCCESS' },
  { id: '2', time: '2026-04-25T11:54:00Z', system: 'ERP 연동', direction: 'OUT', count: 3, durationMs: 245, result: 'SUCCESS' },
  { id: '3', time: '2026-04-25T11:54:00Z', system: 'AI 서비스', direction: 'IN', count: 1, durationMs: 380, result: 'SUCCESS' },
  { id: '4', time: '2026-04-25T11:53:00Z', system: 'IoT 게이트웨이', direction: 'IN', count: 48, durationMs: 11, result: 'SUCCESS' },
  { id: '5', time: '2026-04-25T11:52:00Z', system: '기상청 API', direction: 'IN', count: 0, durationMs: 2100, result: 'FAILURE' },
  { id: '6', time: '2026-04-25T11:50:00Z', system: 'ERP 연동', direction: 'IN', count: 12, durationMs: 310, result: 'SUCCESS' },
];

const STATUS_CONFIG: Record<IntegrationStatus, { label: string; dot: string; text: string }> = {
  CONNECTED: { label: '연결됨', dot: 'bg-green-500', text: 'text-green-700' },
  ERROR: { label: '오류', dot: 'bg-red-500', text: 'text-red-600' },
  PENDING: { label: '대기중', dot: 'bg-amber-500', text: 'text-amber-600' },
  DISABLED: { label: '비활성', dot: 'bg-gray-300', text: 'text-gray-400' },
};

export default function DataHubApiPage() {
  const [systems, setSystems] = useState<IntegrationSystem[]>(integrations);

  const handleSync = (name: string) => {
    notify.success(`${name} 동기화를 시작합니다.`);
  };

  const handleReconnect = (name: string) => {
    setSystems((prev) =>
      prev.map((s) => (s.name === name ? { ...s, status: 'PENDING' as IntegrationStatus } : s))
    );
    notify.success(`${name} 재연결을 시도합니다.`);
  };

  const handleSettings = (name: string) => {
    notify.success(`${name} 설정 화면으로 이동합니다.`);
  };

  const connectedCount = systems.filter((s) => s.status === 'CONNECTED').length;
  const errorCount = systems.filter((s) => s.status === 'ERROR').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">API 연동 현황</h1>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-sm text-gray-500">
              연결됨 <span className="font-semibold text-green-600">{connectedCount}</span>
            </span>
            <span className="text-sm text-gray-500">
              오류 <span className="font-semibold text-red-500">{errorCount}</span>
            </span>
          </div>
        </div>
        <Button
          variant="outline"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => notify.success('전체 시스템 상태를 새로고침합니다.')}
        >
          전체 새로고침
        </Button>
      </div>

      {/* System cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {systems.map((sys) => {
          const cfg = STATUS_CONFIG[sys.status];
          return (
            <div key={sys.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full inline-block ${cfg.dot}`} />
                  <span className="font-semibold text-gray-900">{sys.name}</span>
                </div>
                <span className={`text-xs font-medium ${cfg.text}`}>{cfg.label}</span>
              </div>

              <div className="space-y-1 text-sm text-gray-500 mb-3">
                {sys.note && <p className="text-xs text-gray-400">{sys.note}</p>}
                <p>마지막 동기화: <span className="text-gray-700">{sys.lastSync}</span></p>
                {sys.syncInterval !== '-' && (
                  <p>동기화 간격: <span className="text-gray-700">{sys.syncInterval}</span></p>
                )}
              </div>

              <div className="flex gap-2">
                {sys.status === 'CONNECTED' && (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleSync(sys.name)}>
                    동기화
                  </Button>
                )}
                {sys.status === 'ERROR' && (
                  <Button size="sm" className="h-7 text-xs" onClick={() => handleReconnect(sys.name)}>
                    재연결
                  </Button>
                )}
                {sys.status === 'PENDING' && (
                  <Button size="sm" className="h-7 text-xs" onClick={() => handleSettings(sys.name)}>
                    설정
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  leftIcon={<Settings className="h-3 w-3" />}
                  onClick={() => handleSettings(sys.name)}
                >
                  설정
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Integration detail table */}
      <Card>
        <CardHeader>
          <CardTitle>연동 시스템 상세</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>시스템명</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>엔드포인트</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>마지막 동기화</TableHead>
                  <TableHead>동기화 간격</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {systems.map((sys) => {
                  const cfg = STATUS_CONFIG[sys.status];
                  return (
                    <TableRow key={sys.id}>
                      <TableCell className="font-medium">{sys.name}</TableCell>
                      <TableCell className="text-sm text-gray-500">{sys.type}</TableCell>
                      <TableCell className="font-mono text-xs text-gray-600">{sys.endpoint}</TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
                          <span className={cfg.text}>{cfg.label}</span>
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{sys.lastSync}</TableCell>
                      <TableCell className="text-sm">{sys.syncInterval}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleSync(sys.name)}>
                            동기화
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleSettings(sys.name)}>
                            설정
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Sync history */}
      <Card>
        <CardHeader>
          <CardTitle>동기화 이력 (최근 20건)</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>시간</TableHead>
                  <TableHead>시스템</TableHead>
                  <TableHead>방향</TableHead>
                  <TableHead>건수</TableHead>
                  <TableHead>소요시간 (ms)</TableHead>
                  <TableHead>결과</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {syncHistory.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-sm font-mono">
                      {format(new Date(row.time), 'HH:mm:ss', { locale: ko })}
                    </TableCell>
                    <TableCell>{row.system}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                        row.direction === 'IN' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                      }`}>
                        {row.direction === 'IN'
                          ? <ArrowRight className="h-3 w-3" />
                          : <ArrowLeft className="h-3 w-3" />}
                        {row.direction}
                      </span>
                    </TableCell>
                    <TableCell>{row.count}건</TableCell>
                    <TableCell>
                      <span className={row.durationMs > 1000 ? 'text-amber-600 font-medium' : ''}>
                        {row.durationMs.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        row.result === 'SUCCESS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                      }`}>
                        {row.result === 'SUCCESS' ? '성공' : '실패'}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </div>
  );
}
