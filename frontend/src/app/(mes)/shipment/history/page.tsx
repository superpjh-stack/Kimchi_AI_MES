'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Download, FileText } from 'lucide-react';
import { format, subDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useShipmentList } from '@/features/shipment/api';
import { notify } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

interface ShipmentHistoryRow {
  id: string;
  shipmentNumber: string;
  shippedDate: string;
  customer: string;
  item: string;
  qtyKg: number;
  lotNumber: string;
  assignedTo: string;
  notes: string;
}

const mockHistory: ShipmentHistoryRow[] = [
  { id: '1', shipmentNumber: 'SHIP-20260424-003', shippedDate: '2026-04-25T09:00:00Z', customer: '대구한식유통', item: '열무김치(2kg)', qtyKg: 80, lotNumber: 'KK-20260424-YEOLMU-001', assignedTo: '박물류', notes: '' },
  { id: '2', shipmentNumber: 'SHIP-20260424-002', shippedDate: '2026-04-25T08:30:00Z', customer: '인천농협하나로', item: '포기김치(5kg)', qtyKg: 500, lotNumber: 'KK-20260423-CABBAGE-002', assignedTo: '최물류', notes: '' },
  { id: '3', shipmentNumber: 'SHIP-20260422-001', shippedDate: '2026-04-22T14:00:00Z', customer: '서울김치마트', item: '깍두기(3kg)', qtyKg: 120, lotNumber: 'KK-20260421-RADISH-001', assignedTo: '이물류', notes: '냉장 배송' },
  { id: '4', shipmentNumber: 'SHIP-20260420-002', shippedDate: '2026-04-20T10:00:00Z', customer: '광주로컬푸드', item: '포기김치(5kg)', qtyKg: 250, lotNumber: 'KK-20260419-CABBAGE-001', assignedTo: '박물류', notes: '' },
  { id: '5', shipmentNumber: 'SHIP-20260418-001', shippedDate: '2026-04-18T11:00:00Z', customer: '부산신선식품', item: '총각김치(5kg)', qtyKg: 150, lotNumber: 'KK-20260417-CHONGGAK-001', assignedTo: '이물류', notes: '' },
  { id: '6', shipmentNumber: 'SHIP-20260415-003', shippedDate: '2026-04-15T09:30:00Z', customer: '대전한마트', item: '열무김치(2kg)', qtyKg: 60, lotNumber: 'KK-20260414-YEOLMU-002', assignedTo: '최물류', notes: '급배송' },
  { id: '7', shipmentNumber: 'SHIP-20260412-001', shippedDate: '2026-04-12T13:00:00Z', customer: '서울김치마트', item: '포기김치(5kg)', qtyKg: 400, lotNumber: 'KK-20260411-CABBAGE-003', assignedTo: '박물류', notes: '' },
  { id: '8', shipmentNumber: 'SHIP-20260410-002', shippedDate: '2026-04-10T10:00:00Z', customer: '인천농협하나로', item: '깍두기(3kg)', qtyKg: 90, lotNumber: 'KK-20260409-RADISH-001', assignedTo: '이물류', notes: '' },
];

const customerChartData = [
  { name: '서울김치마트', kg: 480 },
  { name: '인천농협하나로', kg: 590 },
  { name: '대구한식유통', kg: 80 },
  { name: '부산신선식품', kg: 150 },
  { name: '광주로컬푸드', kg: 250 },
  { name: '대전한마트', kg: 60 },
];

const today = new Date();
const defaultStart = format(subDays(today, 30), 'yyyy-MM-dd');
const defaultEnd = format(today, 'yyyy-MM-dd');

export default function ShipmentHistoryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [customerSearch, setCustomerSearch] = useState(searchParams.get('customer') ?? '');
  const [itemSearch, setItemSearch] = useState(searchParams.get('item') ?? '');

  const startDate = searchParams.get('startDate') ?? defaultStart;
  const endDate = searchParams.get('endDate') ?? defaultEnd;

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

  const { data, isLoading } = useShipmentList({ status: 'SHIPPED' });

  const rows = data?.data?.length
    ? data.data.map((s) => ({
        id: s.id,
        shipmentNumber: s.shipmentNumber,
        shippedDate: s.shippedDate ?? s.scheduledDate,
        customer: s.partner.name,
        item: s.items[0]?.item.nameKo ?? '-',
        qtyKg: s.items.reduce((sum, i) => sum + i.shippedQty, 0),
        lotNumber: s.items[0]?.lotNumber ?? '-',
        assignedTo: s.confirmedBy ?? '-',
        notes: s.notes ?? '',
      }))
    : mockHistory;

  const filtered = rows.filter((r) => {
    const matchCustomer = !customerSearch || r.customer.includes(customerSearch);
    const matchItem = !itemSearch || r.item.includes(itemSearch);
    return matchCustomer && matchItem;
  });

  const totalCount = filtered.length;
  const totalKg = filtered.reduce((sum, r) => sum + r.qtyKg, 0);
  const uniqueCustomers = new Set(filtered.map((r) => r.customer)).size;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">출하 이력</h1>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">이번달 출하건수</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{totalCount}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">이번달 출하량</p>
            <p className="mt-1 text-2xl font-bold text-green-600">{totalKg.toLocaleString()}kg</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">이번달 거래처수</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">{uniqueCustomers}개사</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">전월 대비</p>
            <p className="mt-1 text-2xl font-bold text-brand">+12.4%</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="flex gap-2 items-center">
          <Input
            type="date"
            className="w-40"
            value={startDate}
            onChange={(e) => updateParams({ startDate: e.target.value })}
          />
          <span className="text-gray-400 text-sm">~</span>
          <Input
            type="date"
            className="w-40"
            value={endDate}
            onChange={(e) => updateParams({ endDate: e.target.value })}
          />
        </div>
        <div className="w-44">
          <Input
            placeholder="거래처 검색"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <Input
            placeholder="품목 검색"
            value={itemSearch}
            onChange={(e) => setItemSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <Button
          variant="outline"
          className="h-11"
          onClick={() => updateParams({ customer: customerSearch, item: itemSearch })}
        >
          조회
        </Button>
        <div className="ml-auto">
          <Button
            variant="outline"
            className="h-11 gap-2"
            onClick={() => notify.info('엑셀 다운로드를 준비합니다.', '엑셀 다운로드')}
          >
            <Download className="h-4 w-4" />
            엑셀 다운로드
          </Button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={8} cols={8} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="출하 이력이 없습니다"
          description="조건에 맞는 출하 이력을 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>출하번호</TableHead>
                <TableHead>출하일</TableHead>
                <TableHead>거래처</TableHead>
                <TableHead>품목명</TableHead>
                <TableHead>수량(kg)</TableHead>
                <TableHead>LOT번호</TableHead>
                <TableHead>담당자</TableHead>
                <TableHead>비고</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-xs font-medium text-gray-900">
                    {row.shipmentNumber}
                  </TableCell>
                  <TableCell>
                    {format(new Date(row.shippedDate), 'yyyy.MM.dd', { locale: ko })}
                  </TableCell>
                  <TableCell className="font-medium">{row.customer}</TableCell>
                  <TableCell>{row.item}</TableCell>
                  <TableCell className="font-medium">{row.qtyKg.toLocaleString()}</TableCell>
                  <TableCell className="font-mono text-xs">{row.lotNumber}</TableCell>
                  <TableCell>{row.assignedTo}</TableCell>
                  <TableCell className="text-gray-500 text-xs">{row.notes || '-'}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="gap-1"
                      onClick={() => notify.info(`${row.shipmentNumber} 출하확인서를 출력합니다.`, '출하확인서')}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      출하확인서
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Summary chart */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">거래처별 이번달 출하량</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={customerChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} unit="kg" />
              <Tooltip formatter={(v: number) => [`${v}kg`, '출하량']} />
              <Legend />
              <Bar dataKey="kg" name="출하량(kg)" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
