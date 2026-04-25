'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, X, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useShipmentList } from '@/features/shipment/api';
import { notify } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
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
import { Card, CardContent } from '@/components/ui/card';

interface MockOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  items: string;
  totalKg: number;
  requestedDate: string;
  assignedTo: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'CANCELLED';
}

const mockOrders: MockOrder[] = [
  { id: '1', orderNumber: 'SHIP-20260425-001', customerName: '서울김치마트', items: '포기김치(5kg) 외 2종', totalKg: 350, requestedDate: '2026-04-27', assignedTo: '박물류', status: 'PENDING' },
  { id: '2', orderNumber: 'SHIP-20260425-002', customerName: '부산신선식품', items: '깍두기(3kg) 외 1종', totalKg: 180, requestedDate: '2026-04-26', assignedTo: '이물류', status: 'CONFIRMED' },
  { id: '3', orderNumber: 'SHIP-20260424-003', customerName: '대구한식유통', items: '열무김치(2kg)', totalKg: 80, requestedDate: '2026-04-25', assignedTo: '박물류', status: 'SHIPPED' },
  { id: '4', orderNumber: 'SHIP-20260424-002', customerName: '인천농협하나로', items: '포기김치(5kg)', totalKg: 500, requestedDate: '2026-04-25', assignedTo: '최물류', status: 'SHIPPED' },
  { id: '5', orderNumber: 'SHIP-20260423-001', customerName: '서울김치마트', items: '총각김치(5kg)', totalKg: 200, requestedDate: '2026-04-24', assignedTo: '이물류', status: 'CANCELLED' },
];

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'PENDING', label: '대기중' },
  { value: 'CONFIRMED', label: '확정' },
  { value: 'SHIPPED', label: '출하완료' },
  { value: 'CANCELLED', label: '취소' },
];

const PARTNER_OPTIONS = [
  { value: '', label: '거래처 선택' },
  { value: '서울김치마트', label: '서울김치마트' },
  { value: '부산신선식품', label: '부산신선식품' },
  { value: '대구한식유통', label: '대구한식유통' },
  { value: '인천농협하나로', label: '인천농협하나로' },
];

const ITEM_OPTIONS = [
  { value: '', label: '품목 선택' },
  { value: '포기김치(5kg)', label: '포기김치(5kg)' },
  { value: '깍두기(3kg)', label: '깍두기(3kg)' },
  { value: '열무김치(2kg)', label: '열무김치(2kg)' },
  { value: '총각김치(5kg)', label: '총각김치(5kg)' },
];

type OrderStatus = MockOrder['status'];

function getStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'PENDING':
      return <Badge variant="info" dot>대기중</Badge>;
    case 'CONFIRMED':
      return <Badge variant="brand" dot>확정</Badge>;
    case 'SHIPPED':
      return <Badge variant="success" dot>출하완료</Badge>;
    case 'CANCELLED':
      return <Badge variant="danger" dot>취소</Badge>;
  }
}

interface ShipmentFormState {
  partner: string;
  scheduledDate: string;
  item: string;
  qty: string;
}

export default function ShipmentOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const statusFilter = searchParams.get('status') ?? '';

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ShipmentFormState>({
    partner: '',
    scheduledDate: '',
    item: '',
    qty: '',
  });

  const handleFormSubmit = () => {
    if (!form.partner || !form.scheduledDate || !form.item || !form.qty) {
      notify.error('모든 필드를 입력해주세요.', '입력 오류');
      return;
    }
    notify.success('출하 지시가 등록되었습니다.', '지시 등록');
    setShowForm(false);
    setForm({ partner: '', scheduledDate: '', item: '', qty: '' });
  };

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

  // Try real API, fall back to mock data
  const { data, isLoading } = useShipmentList({
    status: (statusFilter as OrderStatus) || undefined,
    search: search || undefined,
  });

  const orders = data?.data?.length
    ? data.data.map((s) => ({
        id: s.id,
        orderNumber: s.shipmentNumber,
        customerName: s.partner.name,
        items: `${s.items[0]?.item.nameKo ?? '품목'} 외 ${s.items.length - 1}종`,
        totalKg: s.items.reduce((sum, i) => sum + i.orderedQty, 0),
        requestedDate: s.scheduledDate,
        assignedTo: s.confirmedBy ?? '-',
        status: s.status as OrderStatus,
      }))
    : mockOrders;

  const filtered = orders.filter((o) => {
    const matchStatus = !statusFilter || o.status === statusFilter;
    const matchSearch =
      !search ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.includes(search);
    return matchStatus && matchSearch;
  });

  const total = filtered.length;
  const pending = filtered.filter((o) => o.status === 'PENDING').length;
  const confirmed = filtered.filter((o) => o.status === 'CONFIRMED').length;
  const shipped = filtered.filter((o) => o.status === 'SHIPPED').length;

  const handleConfirm = (order: MockOrder) => {
    notify.success(`${order.orderNumber} 지시가 확정되었습니다.`, '출하 확정');
  };

  const handleShip = (order: MockOrder) => {
    notify.success(`${order.orderNumber} 출하 처리가 완료되었습니다.`, '출하 처리');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">출하 지시 관리</h1>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-1.5" />
          지시 등록
        </Button>
      </div>

      {/* 지시 등록 Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">출하 지시 등록</h2>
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
                <label className="block text-xs font-medium text-gray-700 mb-1">거래처</label>
                <Select
                  options={PARTNER_OPTIONS}
                  value={form.partner}
                  onChange={(e) => setForm((f) => ({ ...f, partner: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">출하예정일</label>
                <Input
                  type="date"
                  value={form.scheduledDate}
                  onChange={(e) => setForm((f) => ({ ...f, scheduledDate: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">품목</label>
                <Select
                  options={ITEM_OPTIONS}
                  value={form.item}
                  onChange={(e) => setForm((f) => ({ ...f, item: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">수량 (kg)</label>
                <Input
                  type="number"
                  min={1}
                  placeholder="수량 입력"
                  value={form.qty}
                  onChange={(e) => setForm((f) => ({ ...f, qty: e.target.value }))}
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
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">전체</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">대기중</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">{pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">확정</p>
            <p className="mt-1 text-2xl font-bold text-brand">{confirmed}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">출하완료</p>
            <p className="mt-1 text-2xl font-bold text-green-600">{shipped}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-44">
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
        <div className="w-64">
          <Input
            placeholder="거래처, 지시번호 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ search });
            }}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => updateParams({ search })}
        >
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={8} cols={8} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="출하 지시 내역이 없습니다"
          description="조건에 맞는 출하 지시를 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>지시번호</TableHead>
                <TableHead>거래처명</TableHead>
                <TableHead>품목/수량</TableHead>
                <TableHead>요청납기일</TableHead>
                <TableHead>담당자</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-xs font-medium text-gray-900">
                    {order.orderNumber}
                  </TableCell>
                  <TableCell className="font-medium">{order.customerName}</TableCell>
                  <TableCell>
                    <span className="text-sm text-gray-700">{order.items}</span>
                    <span className="ml-1 text-xs text-gray-400">({order.totalKg}kg)</span>
                  </TableCell>
                  <TableCell>
                    {format(new Date(order.requestedDate), 'yyyy.MM.dd', { locale: ko })}
                  </TableCell>
                  <TableCell>{order.assignedTo}</TableCell>
                  <TableCell>{getStatusBadge(order.status)}</TableCell>
                  <TableCell>
                    {order.status === 'PENDING' && (
                      <Button size="sm" variant="outline" onClick={() => handleConfirm(order)}>
                        확정
                      </Button>
                    )}
                    {order.status === 'CONFIRMED' && (
                      <Button size="sm" onClick={() => handleShip(order)}>
                        출하처리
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
  );
}
