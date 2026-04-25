'use client';

import { useState, useRef } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Upload, FileSpreadsheet, FileText, Download, AlertCircle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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

const IMPORT_TYPE_OPTIONS = [
  { value: '', label: '임포트 유형 선택' },
  { value: '입고 데이터', label: '입고 데이터' },
  { value: '품목 마스터', label: '품목 마스터' },
  { value: '공급업체 정보', label: '공급업체 정보' },
];

interface ImportRecord {
  id: string;
  createdAt: string;
  type: string;
  fileName: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  status: 'COMPLETED' | 'FAILED' | 'PENDING';
}

interface ValidationResult {
  totalRows: number;
  validRows: number;
  errorRows: number;
  errors: Array<{ row: number; message: string }>;
}

const SUPPORTED_TYPES = [
  { icon: <FileSpreadsheet className="h-8 w-8 text-green-600" />, label: '입고 데이터', format: 'Excel/CSV', desc: '입고번호, 거래처, 품목, 수량, 검사결과' },
  { icon: <FileSpreadsheet className="h-8 w-8 text-blue-600" />, label: '품목 마스터', format: 'Excel', desc: '품목코드, 품목명, 유형, 단위, 표준단가' },
  { icon: <FileSpreadsheet className="h-8 w-8 text-purple-600" />, label: '공급업체 정보', format: 'Excel', desc: '거래처코드, 거래처명, 담당자, 연락처' },
];

const mockImports: ImportRecord[] = [
  { id: '1', createdAt: '2026-04-24T09:00:00Z', type: '입고 데이터', fileName: 'receiving_april.xlsx', totalRows: 50, validRows: 48, errorRows: 2, status: 'COMPLETED' },
  { id: '2', createdAt: '2026-04-20T14:00:00Z', type: '품목 마스터', fileName: 'items_master_v2.xlsx', totalRows: 30, validRows: 30, errorRows: 0, status: 'COMPLETED' },
];

const STATUS_CONFIG = {
  COMPLETED: { label: '완료', className: 'bg-green-100 text-green-700' },
  FAILED: { label: '실패', className: 'bg-red-100 text-red-600' },
  PENDING: { label: '처리중', className: 'bg-gray-100 text-gray-600' },
};

const MOCK_VALIDATION: ValidationResult = {
  totalRows: 25,
  validRows: 23,
  errorRows: 2,
  errors: [
    { row: 8, message: '품목코드가 존재하지 않습니다. (ITEM-999)' },
    { row: 17, message: '수량 값이 유효하지 않습니다. (음수 불가)' },
  ],
};

export default function DataHubImportPage() {
  const [importType, setImportType] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [imports, setImports] = useState<ImportRecord[]>(mockImports);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setValidationResult(null);
    notify.success(`파일 "${file.name}"이 선택되었습니다.`);
  };

  const handleUpload = () => {
    if (!importType) { notify.error('임포트 유형을 선택하세요.'); return; }
    if (!selectedFile) { notify.error('파일을 선택하세요.'); return; }
    // Simulate validation
    setValidationResult(MOCK_VALIDATION);
    notify.success('파일 유효성 검사가 완료되었습니다.');
  };

  const handleImport = () => {
    if (!validationResult || validationResult.errorRows > 0) {
      notify.error('오류를 수정한 후 가져오기를 진행하세요.');
      return;
    }
    const record: ImportRecord = {
      id: String(Date.now()),
      createdAt: new Date().toISOString(),
      type: importType,
      fileName: selectedFile?.name ?? '',
      totalRows: validationResult.totalRows,
      validRows: validationResult.validRows,
      errorRows: 0,
      status: 'COMPLETED',
    };
    setImports((prev) => [record, ...prev]);
    setSelectedFile(null);
    setValidationResult(null);
    notify.success('데이터 가져오기가 완료되었습니다.', '데이터 가져오기');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">데이터 가져오기</h1>
      </div>

      {/* Supported types */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SUPPORTED_TYPES.map((t) => (
          <div key={t.label} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              {t.icon}
              <div>
                <p className="font-semibold text-gray-900">{t.label}</p>
                <p className="text-xs text-gray-400">{t.format}</p>
              </div>
            </div>
            <p className="text-xs text-gray-500">{t.desc}</p>
          </div>
        ))}
      </div>

      {/* Upload section */}
      <Card>
        <CardHeader>
          <CardTitle>파일 업로드</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">임포트 유형</label>
              <Select
                options={IMPORT_TYPE_OPTIONS}
                value={importType}
                onChange={(e) => setImportType(e.target.value)}
              />
            </div>
          </div>

          {/* Drop zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
              dragOver ? 'border-brand bg-brand-50' : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleFileDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileSelect(f);
              }}
            />
            <Upload className="h-10 w-10 text-gray-400 mx-auto mb-3" />
            {selectedFile ? (
              <div>
                <p className="font-medium text-gray-700">{selectedFile.name}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            ) : (
              <div>
                <p className="text-gray-600 font-medium">파일을 드래그하거나 클릭하여 업로드</p>
                <p className="text-xs text-gray-400 mt-1">지원 형식: .xlsx, .xls, .csv</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {IMPORT_TYPE_OPTIONS.filter((o) => o.value).map((t) => (
              <Button
                key={t.value}
                variant="outline"
                size="sm"
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={() => notify.success(`${t.label} 엑셀 템플릿 다운로드를 시작합니다.`)}
              >
                {t.label} 템플릿
              </Button>
            ))}
          </div>

          <Button onClick={handleUpload} disabled={!selectedFile}>
            유효성 검사
          </Button>
        </CardContent>
      </Card>

      {/* Validation result */}
      {validationResult && (
        <Card>
          <CardHeader>
            <CardTitle>유효성 검사 결과</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500 mb-1">전체 행수</p>
                <p className="text-2xl font-bold text-gray-900">{validationResult.totalRows}</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-xs text-gray-500 mb-1">유효한 행수</p>
                <p className="text-2xl font-bold text-green-600">{validationResult.validRows}</p>
              </div>
              <div className={`text-center p-3 rounded-lg ${validationResult.errorRows > 0 ? 'bg-red-50' : 'bg-gray-50'}`}>
                <p className="text-xs text-gray-500 mb-1">오류 행수</p>
                <p className={`text-2xl font-bold ${validationResult.errorRows > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  {validationResult.errorRows}
                </p>
              </div>
            </div>

            {validationResult.errors.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">오류 상세</p>
                <div className="space-y-2">
                  {validationResult.errors.map((err) => (
                    <div key={err.row} className="flex items-start gap-2 p-2 bg-red-50 rounded-lg text-sm">
                      <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span className="text-red-700">
                        <span className="font-medium">{err.row}행:</span> {err.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validationResult.errorRows === 0 && (
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg text-sm text-green-700">
                <CheckCircle className="h-4 w-4" />
                오류 없이 모든 행이 유효합니다. 가져오기를 진행할 수 있습니다.
              </div>
            )}

            <Button onClick={handleImport} disabled={validationResult.errorRows > 0}>
              가져오기 실행
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Import history */}
      <Card>
        <CardHeader>
          <CardTitle>가져오기 이력</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>요청일시</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>파일명</TableHead>
                  <TableHead>전체행</TableHead>
                  <TableHead>유효행</TableHead>
                  <TableHead>오류행</TableHead>
                  <TableHead>상태</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {imports.map((row) => {
                  const cfg = STATUS_CONFIG[row.status];
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="text-sm">
                        {format(new Date(row.createdAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                      </TableCell>
                      <TableCell>{row.type}</TableCell>
                      <TableCell className="font-mono text-xs">{row.fileName}</TableCell>
                      <TableCell>{row.totalRows}</TableCell>
                      <TableCell className="text-green-600 font-medium">{row.validRows}</TableCell>
                      <TableCell>
                        <span className={row.errorRows > 0 ? 'text-red-500 font-medium' : 'text-gray-400'}>
                          {row.errorRows}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cfg.className}`}>
                          {cfg.label}
                        </span>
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
