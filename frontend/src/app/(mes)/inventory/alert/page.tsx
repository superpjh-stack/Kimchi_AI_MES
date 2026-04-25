'use client';

import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import { useInventoryList } from '@/features/inventory/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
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
import type { StockStatus } from '@/types';

interface MockAlert {
  id: string;
  itemName: string;
  unit: string;
  currentQty: number;
  minQty: number;
  maxQty: number;
  status: StockStatus;
  nearExpiryLots: number;
  lastAlertAt: string | null;
}

const mockAlerts: MockAlert[] = [
  { id: '1', itemName: '배추', unit: 'KG', currentQty: 750, minQty: 500, maxQty: 5000, status: 'NORMAL', nearExpiryLots: 0, lastAlertAt: null },
  { id: '2', itemName: '고춧가루', unit: 'KG', currentQty: 180, minQty: 200, maxQty: 1000, status: 'LOW', nearExpiryLots: 1, lastAlertAt: '2026-04-24T08:00:00Z' },
  { id: '3', itemName: '마늘', unit: 'KG', currentQty: 30, minQty: 100, maxQty: 500, status: 'CRITICAL', nearExpiryLots: 0, lastAlertAt: '2026-04-25T07:00:00Z' },
  { id: '4', itemName: '생강', unit: 'KG', currentQty: 80, minQty: 50, maxQty: 300, status: 'NORMAL', nearExpiryLots: 0, lastAlertAt: null },
  { id: '5', itemName: '천일염', unit: 'KG', currentQty: 1500, minQty: 200, maxQty: 3000, status: 'NORMAL', nearExpiryLots: 0, lastAlertAt: null },
  { id: '6', itemName: '참치액젓', unit: 'L', currentQty: 0, minQty: 50, maxQty: 200, status: 'OUT_OF_STOCK', nearExpiryLots: 0, lastAlertAt: '2026-04-25T06:00:00Z' },
  { id: '7', itemName: '포장용기(5kg)', unit: 'EA', currentQty: 8500, minQty: 1000, maxQty: 5000, status: 'EXCESS', nearExpiryLots: 0, lastAlertAt: null },
];

function StockStatusBadge({ status }: { status: StockStatus }) {
  const map: Record<StockStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' }> = {
    NORMAL: { label: '정상', variant: 'success' },
    LOW: { label: '부족', variant: 'warning' },
    CRITICAL: { label: '위험', variant: 'danger' },
    OUT_OF_STOCK: { label: '품절', variant: 'danger' },
    EXCESS: { label: '과잉', variant: 'info' },
  };
  const config = map[status];
  return (
    <Badge
      variant={config.variant}
      dot
      className={status === 'OUT_OF_STOCK' ? 'font-bold' : ''}
    >
      {config.label}
    </Badge>
  );
}

const ALERT_STATUSES: StockStatus[] = ['LOW', 'CRITICAL', 'OUT_OF_STOCK'];

export default function InventoryAlertPage() {
  const { isManager } = useAuth();

  // Try to get live data, fall back to mock data
  const { data: apiData } = useInventoryList({ lowStockOnly: false });
  // Use mock data since API is not yet integrated on this page
  const displayData = mockAlerts;

  const normalCount = displayData.filter((i) => i.status === 'NORMAL').length;
  const lowCount = displayData.filter((i) => i.status === 'LOW').length;
  const criticalCount = displayData.filter((i) => i.status === 'CRITICAL').length;
  const outOfStockCount = displayData.filter((i) => i.status === 'OUT_OF_STOCK').length;
  const excessCount = displayData.filter((i) => i.status === 'EXCESS').length;
  const alertCount = lowCount + criticalCount + outOfStockCount;

  void apiData; // referenced to avoid unused variable warning

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">재고 알림</h1>
        {alertCount > 0 && (
          <Badge variant="danger" dot className="text-sm px-3 py-1">
            {alertCount}건 주의 필요
          </Badge>
        )}
      </div>

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">전체 품목</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{displayData.length}종</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">정상</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{normalCount}종</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">부족</p>
            <p className="text-2xl font-bold text-amber-500 mt-1">{lowCount}종</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">위험</p>
            <p className="text-2xl font-bold text-red-500 mt-1">{criticalCount + outOfStockCount}종</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-gray-500">과잉</p>
            <p className="text-2xl font-bold text-blue-500 mt-1">{excessCount}종</p>
          </CardContent>
        </Card>
      </div>

      {/* Alert table */}
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>품목명</TableHead>
              <TableHead>단위</TableHead>
              <TableHead className="text-right">현재재고</TableHead>
              <TableHead className="text-right">최소기준</TableHead>
              <TableHead className="text-right">최대기준</TableHead>
              <TableHead>상태</TableHead>
              <TableHead className="text-center">만료임박 LOT</TableHead>
              <TableHead>마지막 알림</TableHead>
              <TableHead>조치</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayData.map((item) => {
              const isHighAlert = item.status === 'CRITICAL' || item.status === 'OUT_OF_STOCK';
              const needsAction = ALERT_STATUSES.includes(item.status);
              return (
                <TableRow
                  key={item.id}
                  className={twMerge(isHighAlert ? 'bg-red-50' : '')}
                >
                  <TableCell className="font-medium">{item.itemName}</TableCell>
                  <TableCell className="text-gray-500">{item.unit}</TableCell>
                  <TableCell className={twMerge(
                    'text-right font-semibold',
                    isHighAlert ? 'text-red-600' :
                    item.status === 'LOW' ? 'text-amber-600' : 'text-gray-900'
                  )}>
                    {item.currentQty.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right text-gray-500">{item.minQty.toLocaleString()}</TableCell>
                  <TableCell className="text-right text-gray-500">{item.maxQty.toLocaleString()}</TableCell>
                  <TableCell>
                    <StockStatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-center">
                    {item.nearExpiryLots > 0 ? (
                      <Badge variant="warning">{item.nearExpiryLots}건</Badge>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-gray-500">
                    {item.lastAlertAt
                      ? format(new Date(item.lastAlertAt), 'yyyy.MM.dd HH:mm', { locale: ko })
                      : '-'}
                  </TableCell>
                  <TableCell>
                    {needsAction ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!isManager()}
                        className={twMerge(
                          !isManager() ? 'opacity-50 cursor-not-allowed' : ''
                        )}
                      >
                        발주요청
                      </Button>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
