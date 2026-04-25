'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Download, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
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
import { notify } from '@/stores/useNotificationStore';

const MODULE_OPTIONS = [
  { value: '', label: '모듈 선택' },
  { value: '입고데이터', label: '입고 데이터' },
  { value: '재고현황', label: '재고 현황' },
  { value: '생산실적', label: '생산 실적' },
  { value: '품질검사', label: '품질 검사' },
  { value: '출하이력', label: '출하 이력' },
  { value: '발효이력', label: '발효 이력' },
];

const FORMAT_OPTIONS = [
  { value: 'CSV', label: 'CSV' },
  { value: 'EXCEL', label: 'EXCEL' },
  { value: 'JSON', label: 'JSON' },
];

const MODULE_FIELDS: Record<string, string[]> = {
  입고데이터: ['입고번호', '거래처명', '품목코드', '품목명', '입고수량', '입고일자', '검사결과'],
  재고현황: ['품목코드', '품목명', 'LOT번호', '현재수량', '가용수량', '위치', '유통기한'],
  생산실적: ['생산계획번호', '품목명', '계획수량', '실적수량', '불량수량', 'LOT번호', '작업자'],
  품질검사: ['검사번호', 'LOT번호', 'pH값', '염도', '검사결과', '검사자', '검사일시'],
  출하이력: ['출하번호', '거래처명', '품목명', '출하수량', '출하일자', '납기일', '상태'],
  발효이력: ['LOT번호', '발효단계', '온도', 'pH', '염도', '시작일시', '완료일시'],
};

interface ExportRecord {
  id: string;
  createdAt: string;
  module: string;
  format: string;
  period: string;
  count: number;
  sizeKb: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  downloadUrl: string | null;
}

const mockExports: ExportRecord[] = [
  { id: '1', createdAt: '2026-04-25T10:00:00Z', module: '생산실적', format: 'EXCEL', period: '2026-04-01 ~ 2026-04-25', count: 248, sizeKb: 125, status: 'COMPLETED', downloadUrl: '#' },
  { id: '2', createdAt: '2026-04-24T16:00:00Z', module: '품질검사', format: 'CSV', period: '2026-04-01 ~ 2026-04-24', count: 156, sizeKb: 48, status: 'COMPLETED', downloadUrl: '#' },
  { id: '3', createdAt: '2026-04-25T11:30:00Z', module: '입고데이터', format: 'EXCEL', period: '2026-01-01 ~ 2026-04-25', count: 0, sizeKb: 0, status: 'PENDING', downloadUrl: null },
];

const STATUS_CONFIG = {
  PENDING: { label: '처리중', className: 'bg-gray-100 text-gray-600' },
  COMPLETED: { label: '완료', className: 'bg-green-100 text-green-700' },
  FAILED: { label: '실패', className: 'bg-red-100 text-red-600' },
};

export default function DataHubExportPage() {
  const [selectedModule, setSelectedModule] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('EXCEL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [exports, setExports] = useState<ExportRecord[]>(mockExports);

  const availableFields = selectedModule ? MODULE_FIELDS[selectedModule] ?? [] : [];

  const toggleField = (field: string) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });
  };

  const handleExport = () => {
    if (!selectedModule) { notify.error('모듈을 선택하세요.'); return; }
    if (!startDate || !endDate) { notify.error('기간을 선택하세요.'); return; }

    const newRecord: ExportRecord = {
      id: String(Date.now()),
      createdAt: new Date().toISOString(),
      module: selectedModule,
      format: selectedFormat,
      period: `${startDate} ~ ${endDate}`,
      count: 0,
      sizeKb: 0,
      status: 'PENDING',
      downloadUrl: null,
    };
    setExports((prev) => [newRecord, ...prev]);
    notify.success('데이터 내보내기 작업이 시작되었습니다.', '데이터 내보내기');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">데이터 내보내기</h1>
      </div>

      {/* Export form */}
      <Card>
        <CardHeader>
          <CardTitle>내보내기 설정</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">모듈</label>
              <Select
                options={MODULE_OPTIONS}
                value={selectedModule}
                onChange={(e) => {
                  setSelectedModule(e.target.value);
                  setSelectedFields(new Set());
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">형식</label>
              <Select
                options={FORMAT_OPTIONS}
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">시작일</label>
              <Input
                type="date"
                className="w-40"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <span className="pb-1 text-gray-400 text-sm">~</span>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">종료일</label>
              <Input
                type="date"
                className="w-40"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {availableFields.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">포함 필드</label>
              <div className="flex flex-wrap gap-2">
                {availableFields.map((field) => (
                  <label
                    key={field}
                    className="flex items-center gap-1.5 cursor-pointer text-sm"
                  >
                    <input
                      type="checkbox"
                      className="rounded"
                      checked={selectedFields.has(field)}
                      onChange={() => toggleField(field)}
                    />
                    {field}
                  </label>
                ))}
              </div>
            </div>
          )}

          <Button
            className="w-full"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={handleExport}
          >
            다운로드
          </Button>
        </CardContent>
      </Card>

      {/* Export history */}
      <Card>
        <CardHeader>
          <CardTitle>내보내기 이력</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>요청일시</TableHead>
                  <TableHead>모듈</TableHead>
                  <TableHead>형식</TableHead>
                  <TableHead>기간</TableHead>
                  <TableHead>건수</TableHead>
                  <TableHead>크기</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>다운로드</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exports.map((row) => {
                  const cfg = STATUS_CONFIG[row.status];
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="text-sm">
                        {format(new Date(row.createdAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                      </TableCell>
                      <TableCell>{row.module}</TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-xs">
                          <FileText className="h-3.5 w-3.5 text-gray-400" />
                          {row.format}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">{row.period}</TableCell>
                      <TableCell>{row.count > 0 ? `${row.count.toLocaleString()}건` : '-'}</TableCell>
                      <TableCell>{row.sizeKb > 0 ? `${row.sizeKb} KB` : '-'}</TableCell>
                      <TableCell>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}>
                          {cfg.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        {row.status === 'COMPLETED' && row.downloadUrl ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-brand"
                            leftIcon={<Download className="h-3.5 w-3.5" />}
                            onClick={() => notify.success('다운로드를 시작합니다.')}
                          >
                            다운로드
                          </Button>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </div>
  );
}
