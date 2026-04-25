'use client';

import { useState } from 'react';
import { Plus, Edit2, Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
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
import type { ProcessType } from '@/types';

interface ProcessRow {
  id: string;
  code: string;
  name: string;
  processType: ProcessType;
  sequence: number;
  description: string;
  isActive: boolean;
}

const PROCESS_TYPE_OPTIONS = [
  { value: '', label: '전체' },
  { value: 'PRODUCTION', label: 'PRODUCTION' },
  { value: 'QUALITY', label: 'QUALITY' },
  { value: 'FERMENTATION', label: 'FERMENTATION' },
  { value: 'LOGISTICS', label: 'LOGISTICS' },
];

const PROCESS_TYPE_BADGE: Record<ProcessType, { label: string; className: string }> = {
  PRODUCTION: { label: '생산', className: 'bg-blue-100 text-blue-700' },
  QUALITY: { label: '품질', className: 'bg-green-100 text-green-700' },
  FERMENTATION: { label: '발효', className: 'bg-purple-100 text-purple-700' },
  LOGISTICS: { label: '물류', className: 'bg-amber-100 text-amber-700' },
};

const initialProcesses: ProcessRow[] = [
  { id: '1', code: 'PROC-001', name: '원재료 입고', processType: 'PRODUCTION', sequence: 1, description: '외부 공급처로부터 원재료 수령 및 검수', isActive: true },
  { id: '2', code: 'PROC-002', name: '원재료 선별', processType: 'PRODUCTION', sequence: 2, description: '배추 크기/품질 선별 및 등급 분류', isActive: true },
  { id: '3', code: 'PROC-003', name: '절임', processType: 'FERMENTATION', sequence: 3, description: '소금물 절임 처리 (4-6시간)', isActive: true },
  { id: '4', code: 'PROC-004', name: '양념 혼합', processType: 'PRODUCTION', sequence: 4, description: '레시피 기준 양념 배합 및 혼합', isActive: true },
  { id: '5', code: 'PROC-005', name: '발효', processType: 'FERMENTATION', sequence: 5, description: '발효실 숙성 (24-72시간)', isActive: true },
  { id: '6', code: 'PROC-006', name: '포장', processType: 'PRODUCTION', sequence: 6, description: '중량 계량 및 포장 처리', isActive: true },
  { id: '7', code: 'PROC-007', name: '품질 검사', processType: 'QUALITY', sequence: 7, description: 'pH/염도/관능검사 최종 확인', isActive: true },
  { id: '8', code: 'PROC-008', name: '출하', processType: 'LOGISTICS', sequence: 8, description: '거래처 출하 처리', isActive: true },
];

export default function MasterProcessesPage() {
  const [processes, setProcesses] = useState<ProcessRow[]>(initialProcesses);
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProcess, setNewProcess] = useState({
    code: '', name: '', processType: 'PRODUCTION' as ProcessType,
    sequence: '', description: '',
  });

  const filtered = processes.filter((p) => {
    if (filterType && p.processType !== filterType) return false;
    if (search && !p.name.includes(search) && !p.code.includes(search)) return false;
    return true;
  });

  const handleAdd = () => {
    if (!newProcess.code || !newProcess.name) {
      notify.error('공정코드와 공정명을 입력하세요.');
      return;
    }
    const seq = parseInt(newProcess.sequence) || processes.length + 1;
    setProcesses((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        code: newProcess.code,
        name: newProcess.name,
        processType: newProcess.processType,
        sequence: seq,
        description: newProcess.description,
        isActive: true,
      },
    ]);
    setNewProcess({ code: '', name: '', processType: 'PRODUCTION', sequence: '', description: '' });
    setShowAddForm(false);
    notify.success('공정이 등록되었습니다.', '공정 등록');
  };

  const toggleActive = (id: string) => {
    setProcesses((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p))
    );
    notify.success('공정 상태가 변경되었습니다.');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">공정 코드 관리</h1>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowAddForm(!showAddForm)}>
          공정 등록
        </Button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">신규 공정 등록</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">공정코드</label>
              <Input
                placeholder="PROC-009"
                value={newProcess.code}
                onChange={(e) => setNewProcess((p) => ({ ...p, code: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">공정명</label>
              <Input
                placeholder="공정명 입력"
                value={newProcess.name}
                onChange={(e) => setNewProcess((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">유형</label>
              <Select
                options={PROCESS_TYPE_OPTIONS.filter((o) => o.value)}
                value={newProcess.processType}
                onChange={(e) => setNewProcess((p) => ({ ...p, processType: e.target.value as ProcessType }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">순서</label>
              <Input
                type="number"
                placeholder="9"
                value={newProcess.sequence}
                onChange={(e) => setNewProcess((p) => ({ ...p, sequence: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">설명</label>
              <Input
                placeholder="공정 설명"
                value={newProcess.description}
                onChange={(e) => setNewProcess((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <Button onClick={handleAdd}>저장</Button>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>취소</Button>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-44">
          <Select
            options={PROCESS_TYPE_OPTIONS}
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          />
        </div>
        <div className="w-56">
          <Input
            placeholder="공정코드, 공정명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <Button variant="outline">조회</Button>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="pt-4">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>공정코드</TableHead>
                  <TableHead>공정명</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>순서</TableHead>
                  <TableHead>설명</TableHead>
                  <TableHead>활성여부</TableHead>
                  <TableHead>수정</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((proc) => {
                  const badge = PROCESS_TYPE_BADGE[proc.processType];
                  return (
                    <TableRow key={proc.id}>
                      <TableCell className="font-mono text-xs font-medium text-gray-900">
                        {proc.code}
                      </TableCell>
                      <TableCell className="font-medium">{proc.name}</TableCell>
                      <TableCell>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${badge.className}`}>
                          {badge.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
                          {proc.sequence}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500 max-w-xs truncate">
                        {proc.description}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => toggleActive(proc.id)}
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            proc.isActive ? 'text-green-600' : 'text-gray-400'
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${proc.isActive ? 'bg-green-500' : 'bg-gray-300'}`} />
                          {proc.isActive ? '활성' : '비활성'}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7"
                          leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                          onClick={() => notify.success(`${proc.name} 수정 기능은 준비 중입니다.`)}
                        >
                          수정
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">
              조건에 맞는 공정이 없습니다.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
