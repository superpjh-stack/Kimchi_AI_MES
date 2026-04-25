'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Search, PlayCircle, CheckCircle, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useProductionPlans, useUpdatePlanStatus } from '@/features/production/api';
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
import { PlanStatusBadgeComp } from '@/components/ui/badge';
import type { PlanStatus } from '@/types';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface OrderRow {
  id: string;
  planNumber: string;
  itemName: string;
  plannedQty: number;
  plannedDate: string;
  operatorName: string;
  status: PlanStatus;
}

interface ConfirmState {
  open: boolean;
  id: string;
  newStatus: PlanStatus;
  label: string;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockOrders: OrderRow[] = [
  { id: '1', planNumber: 'PROD-20260425-001', itemName: '포기김치(5kg)', plannedQty: 500, plannedDate: '2026-04-26', operatorName: '박작업자', status: 'PLANNED' },
  { id: '2', planNumber: 'PROD-20260425-002', itemName: '깍두기(3kg)', plannedQty: 300, plannedDate: '2026-04-26', operatorName: '이작업자', status: 'PLANNED' },
  { id: '3', planNumber: 'PROD-20260424-003', itemName: '열무김치(2kg)', plannedQty: 200, plannedDate: '2026-04-25', operatorName: '최작업자', status: 'IN_PROGRESS' },
  { id: '4', planNumber: 'PROD-20260424-002', itemName: '총각김치(5kg)', plannedQty: 400, plannedDate: '2026-04-25', operatorName: '박작업자', status: 'IN_PROGRESS' },
  { id: '5', planNumber: 'PROD-20260423-001', itemName: '포기김치(5kg)', plannedQty: 600, plannedDate: '2026-04-24', operatorName: '이작업자', status: 'COMPLETED' },
  { id: '6', planNumber: 'PROD-20260422-001', itemName: '깍두기(3kg)', plannedQty: 200, plannedDate: '2026-04-23', operatorName: '최작업자', status: 'CANCELLED' },
];

const ITEM_OPTIONS = [
  { value: '', label: '품목 선택' },
  { value: 'KIMCHI_5KG', label: '포기김치(5kg)' },
  { value: 'KKAKTUGGI_3KG', label: '깍두기(3kg)' },
  { value: 'YEOLMU_2KG', label: '열무김치(2kg)' },
  { value: 'CHONGGAK_5KG', label: '총각김치(5kg)' },
];

const OPERATOR_OPTIONS = [
  { value: '', label: '작업자 선택' },
  { value: 'op1', label: '박작업자' },
  { value: 'op2', label: '이작업자' },
  { value: 'op3', label: '최작업자' },
];

const STATUS_FILTER_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'PLANNED', label: '계획' },
  { value: 'IN_PROGRESS', label: '진행중' },
  { value: 'COMPLETED', label: '완료' },
  { value: 'CANCELLED', label: '취소' },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm">
        <div className="flex items-center gap-3 mb-3">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        </div>
        <p className="text-sm text-gray-600 mb-5">{message}</p>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onCancel}>취소</Button>
          <Button size="sm" onClick={onConfirm}>확인</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProductionOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const status = (searchParams.get('status') ?? '') as PlanStatus | '';
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [showForm, setShowForm] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    id: '',
    newStatus: 'PLANNED',
    label: '',
  });

  // Form state
  const [formItem, setFormItem] = useState('');
  const [formQty, setFormQty] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formOperator, setFormOperator] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (v) params.set(k, v);
        else params.delete(k);
      });
      params.set('page', '1');
      router.push(`?${params.toString()}`);
    },
    [searchParams, router]
  );

  const { data: apiData, isLoading, isError } = useProductionPlans({
    page,
    limit,
    status: status || undefined,
    search: search || undefined,
  });

  const updateStatus = useUpdatePlanStatus();
  const useMock = isError || !apiData;

  const filteredMock = mockOrders.filter((o) => {
    const matchStatus = !status || o.status === status;
    const matchSearch =
      !search ||
      o.planNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.itemName.includes(search);
    return matchStatus && matchSearch;
  });

  const countByStatus = (s: PlanStatus) =>
    useMock
      ? mockOrders.filter((o) => o.status === s).length
      : (apiData?.data ?? []).filter((p) => p.status === s).length;

  const statCards = [
    { label: '전체', value: useMock ? mockOrders.length : (apiData?.meta.total ?? 0), colorClass: 'text-gray-700', bgClass: 'bg-gray-50 border-gray-200', filterVal: '' },
    { label: '계획됨', value: countByStatus('PLANNED'), colorClass: 'text-info', bgClass: 'bg-blue-50 border-blue-200', filterVal: 'PLANNED' },
    { label: '진행중', value: countByStatus('IN_PROGRESS'), colorClass: 'text-brand', bgClass: 'bg-brand-50 border-brand-200', filterVal: 'IN_PROGRESS' },
    { label: '완료', value: countByStatus('COMPLETED'), colorClass: 'text-success', bgClass: 'bg-green-50 border-green-200', filterVal: 'COMPLETED' },
    { label: '취소', value: countByStatus('CANCELLED'), colorClass: 'text-gray-400', bgClass: 'bg-gray-50 border-gray-200', filterVal: 'CANCELLED' },
  ];

  const rows: OrderRow[] = useMock
    ? filteredMock
    : (apiData?.data ?? []).map((p) => ({
        id: p.id,
        planNumber: p.planNumber,
        itemName: p.item.nameKo,
        plannedQty: p.plannedQty,
        plannedDate: p.plannedDate,
        operatorName: p.assignedOperator.name,
        status: p.status,
      }));

  const openConfirm = (id: string, newStatus: PlanStatus, label: string) => {
    setConfirm({ open: true, id, newStatus, label });
  };

  const handleConfirmAction = async () => {
    if (!useMock) {
      await updateStatus.mutateAsync({ id: confirm.id, status: confirm.newStatus });
    }
    setConfirm({ open: false, id: '', newStatus: 'PLANNED', label: '' });
  };

  const bomCalc =
    formQty && !isNaN(parseFloat(formQty))
      ? {
          cabbage: (parseFloat(formQty) * 2.2).toFixed(1),
          pepper: (parseFloat(formQty) * 0.15).toFixed(1),
          salt: (parseFloat(formQty) * 0.1).toFixed(1),
        }
      : null;

  const handleFormSubmit = () => {
    // In production: useCreatePlan().mutate({ itemId: formItem, plannedQty: ..., ... })
    setShowForm(false);
    setFormItem('');
    setFormQty('');
    setFormDate('');
    setFormOperator('');
    setFormNotes('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">생산 지시 관리</h1>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setShowForm((v) => !v)}
        >
          지시 등록
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-5 gap-3">
        {statCards.map((c) => (
          <button
            key={c.label}
            onClick={() => updateParams({ status: c.filterVal })}
            className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${c.bgClass} ${
              status === c.filterVal ? 'ring-2 ring-brand ring-offset-1' : ''
            }`}
          >
            <p className="text-xs text-gray-500 mb-1">{c.label}</p>
            <p className={`text-2xl font-bold ${c.colorClass}`}>{c.value}</p>
          </button>
        ))}
      </div>

      {/* Registration form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">생산 지시 등록</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">품목</label>
              <Select
                options={ITEM_OPTIONS}
                value={formItem}
                onChange={(e) => setFormItem(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">계획수량 (kg)</label>
              <Input
                type="number"
                placeholder="예: 500"
                value={formQty}
                onChange={(e) => setFormQty(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">생산예정일</label>
              <Input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">담당 작업자</label>
              <Select
                options={OPERATOR_OPTIONS}
                value={formOperator}
                onChange={(e) => setFormOperator(e.target.value)}
              />
            </div>
          </div>

          {bomCalc && (
            <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
              <p className="text-xs font-semibold text-blue-800 mb-1.5">
                BOM 자동계산 — 계획수량 {formQty}kg 기준
              </p>
              <ul className="space-y-0.5 text-xs text-blue-700 list-disc list-inside">
                <li>배추: {bomCalc.cabbage}kg (계획수량의 2.2배 소요 예정)</li>
                <li>고춧가루: {bomCalc.pepper}kg (계획수량의 0.15배 소요 예정)</li>
                <li>소금: {bomCalc.salt}kg (계획수량의 0.1배 소요 예정)</li>
              </ul>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">특이사항</label>
            <textarea
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand resize-none"
              rows={3}
              placeholder="특이사항을 입력하세요"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowForm(false)}>
              취소
            </Button>
            <Button onClick={handleFormSubmit}>지시 등록</Button>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-64">
          <Input
            placeholder="지시번호, 품목명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ search });
            }}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-40">
          <Select
            options={STATUS_FILTER_OPTIONS}
            value={status}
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
        <Button
          variant="outline"
          onClick={() => updateParams({ search })}
          className="h-11"
        >
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={8} cols={7} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="생산 지시가 없습니다"
          description="조건에 맞는 생산 지시를 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>지시번호</TableHead>
                <TableHead>품목명</TableHead>
                <TableHead>계획수량</TableHead>
                <TableHead>생산예정일</TableHead>
                <TableHead>담당 작업자</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs font-medium text-gray-900">
                    {order.planNumber}
                  </TableCell>
                  <TableCell className="font-medium">{order.itemName}</TableCell>
                  <TableCell>{order.plannedQty.toLocaleString()}kg</TableCell>
                  <TableCell>
                    {format(new Date(order.plannedDate), 'yyyy.MM.dd', { locale: ko })}
                  </TableCell>
                  <TableCell>{order.operatorName}</TableCell>
                  <TableCell>
                    <PlanStatusBadgeComp status={order.status} />
                  </TableCell>
                  <TableCell>
                    {order.status === 'PLANNED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<PlayCircle className="h-3.5 w-3.5" />}
                        onClick={() => openConfirm(order.id, 'IN_PROGRESS', '시작')}
                      >
                        시작
                      </Button>
                    )}
                    {order.status === 'IN_PROGRESS' && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<CheckCircle className="h-3.5 w-3.5 text-success" />}
                        className="border-success text-success hover:bg-green-50"
                        onClick={() => openConfirm(order.id, 'COMPLETED', '완료')}
                      >
                        완료
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ConfirmDialog
        open={confirm.open}
        title={`생산 지시 ${confirm.label}`}
        message={`해당 생산 지시를 "${confirm.label}" 처리하시겠습니까?`}
        onConfirm={handleConfirmAction}
        onCancel={() =>
          setConfirm({ open: false, id: '', newStatus: 'PLANNED', label: '' })
        }
      />
    </div>
  );
}
