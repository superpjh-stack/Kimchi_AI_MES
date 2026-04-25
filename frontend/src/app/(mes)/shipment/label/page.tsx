'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Printer, Download, History, FileText } from 'lucide-react';
import { notify } from '@/stores/useNotificationStore';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ReadyOrder {
  id: string;
  orderNumber: string;
  customer: string;
  item: string;
  qty: number;
  unit: string;
  lotNumber: string;
  expiryDate: string;
  productionDate: string;
  weightKg: number;
}

interface PrintHistory {
  id: string;
  labelId: string;
  orderNumber: string;
  item: string;
  printedAt: string;
  printedBy: string;
  copies: number;
}

const mockReadyOrders: ReadyOrder[] = [
  { id: '1', orderNumber: 'SHIP-20260425-002', customer: '부산신선식품', item: '깍두기(3kg)', qty: 60, unit: '박스', lotNumber: 'KK-20260425-RADISH-001', expiryDate: '2026-06-25', productionDate: '2026-04-25', weightKg: 3.0 },
  { id: '2', orderNumber: 'SHIP-20260425-003', customer: '광주로컬푸드', item: '포기김치(5kg)', qty: 40, unit: '박스', lotNumber: 'KK-20260425-CABBAGE-001', expiryDate: '2026-06-25', productionDate: '2026-04-25', weightKg: 5.0 },
  { id: '3', orderNumber: 'SHIP-20260425-004', customer: '대전한마트', item: '열무김치(2kg)', qty: 30, unit: '박스', lotNumber: 'KK-20260424-YEOLMU-002', expiryDate: '2026-06-24', productionDate: '2026-04-24', weightKg: 2.0 },
  { id: '4', orderNumber: 'SHIP-20260425-005', customer: '수원농협', item: '총각김치(5kg)', qty: 20, unit: '박스', lotNumber: 'KK-20260423-CHONGGAK-001', expiryDate: '2026-06-23', productionDate: '2026-04-23', weightKg: 5.0 },
];

const mockPrintHistory: PrintHistory[] = [
  { id: 'L001', labelId: 'LBL-20260425-001', orderNumber: 'SHIP-20260424-003', item: '열무김치(2kg)', printedAt: '2026-04-25T08:00:00Z', printedBy: '박물류', copies: 30 },
  { id: 'L002', labelId: 'LBL-20260425-002', orderNumber: 'SHIP-20260424-002', item: '포기김치(5kg)', printedAt: '2026-04-25T07:30:00Z', printedBy: '최물류', copies: 100 },
  { id: 'L003', labelId: 'LBL-20260424-001', orderNumber: 'SHIP-20260423-002', item: '깍두기(3kg)', printedAt: '2026-04-24T16:00:00Z', printedBy: '이물류', copies: 50 },
];

export default function ShipmentLabelPage() {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [previewOrder, setPreviewOrder] = useState<ReadyOrder | null>(mockReadyOrders[0]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === mockReadyOrders.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(mockReadyOrders.map((o) => o.id)));
    }
  };

  const handleGenerateLabel = (orders: ReadyOrder[]) => {
    notify.success(`${orders.length}건의 라벨이 생성되었습니다.`, '라벨 출력');
  };

  const handleBulkGenerate = () => {
    const selected = mockReadyOrders.filter((o) => selectedIds.has(o.id));
    if (selected.length === 0) {
      notify.warning('출력할 항목을 선택해주세요.');
      return;
    }
    handleGenerateLabel(selected);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">출하 라벨 출력</h1>
        <Button onClick={handleBulkGenerate} className="gap-2">
          <FileText className="h-4 w-4" />
          라벨 생성 ({selectedIds.size}건)
        </Button>
      </div>

      {/* Main area: table + preview */}
      <div className="flex gap-4">
        {/* Left: ready-to-ship orders (2/3 width) */}
        <div className="flex-1 min-w-0">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === mockReadyOrders.length}
                      onChange={toggleAll}
                      className="rounded border-gray-300"
                    />
                  </TableHead>
                  <TableHead>지시번호</TableHead>
                  <TableHead>거래처</TableHead>
                  <TableHead>품목</TableHead>
                  <TableHead>수량</TableHead>
                  <TableHead>LOT번호</TableHead>
                  <TableHead>유효기간</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockReadyOrders.map((order) => (
                  <TableRow
                    key={order.id}
                    className={previewOrder?.id === order.id ? 'bg-blue-50' : 'cursor-pointer'}
                    onClick={() => setPreviewOrder(order)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(order.id)}
                        onChange={() => toggleSelect(order.id)}
                        className="rounded border-gray-300"
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs font-medium text-gray-900">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell className="font-medium">{order.customer}</TableCell>
                    <TableCell>{order.item}</TableCell>
                    <TableCell>{order.qty}{order.unit}</TableCell>
                    <TableCell className="font-mono text-xs">{order.lotNumber}</TableCell>
                    <TableCell>
                      {format(new Date(order.expiryDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleGenerateLabel([order])}
                      >
                        라벨 생성
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </div>

        {/* Right: label preview (1/3 width) */}
        <div className="w-72 flex-shrink-0">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">라벨 미리보기</CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              {previewOrder ? (
                <>
                  {/* Label preview */}
                  <div className="border-2 border-gray-800 rounded-lg p-4 bg-white font-mono text-sm space-y-2">
                    <div className="text-center">
                      <p className="text-base font-bold text-gray-900">꽃순이김치</p>
                      <p className="text-sm font-semibold mt-0.5">{previewOrder.item}</p>
                    </div>
                    <hr className="border-gray-400" />
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-500">LOT</span>
                        <span className="font-medium text-gray-800 text-right ml-2 break-all">
                          {previewOrder.lotNumber}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">중량</span>
                        <span className="font-medium">{previewOrder.weightKg.toFixed(1)} kg</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">생산일</span>
                        <span className="font-medium">
                          {format(new Date(previewOrder.productionDate), 'yyyy.MM.dd', { locale: ko })}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">유효기간</span>
                        <span className="font-medium text-red-600">
                          {format(new Date(previewOrder.expiryDate), 'yyyy.MM.dd', { locale: ko })}
                        </span>
                      </div>
                    </div>
                    <hr className="border-gray-400" />
                    {/* Barcode placeholder */}
                    <div className="h-10 bg-gray-100 rounded flex items-center justify-center">
                      <span className="text-xs text-gray-400">[ 바코드 placeholder ]</span>
                    </div>
                    <p className="text-center text-xs text-gray-500">Pyeongchang, Gangwon</p>
                  </div>

                  {/* Action buttons */}
                  <div className="mt-3 space-y-2">
                    <Button
                      className="w-full gap-2"
                      size="sm"
                      onClick={() => notify.info('PDF 다운로드를 준비합니다.', 'PDF 다운로드')}
                    >
                      <Download className="h-3.5 w-3.5" />
                      PDF 다운로드
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full gap-2"
                      size="sm"
                      onClick={() => notify.info('프린터로 전송합니다.', '프린터 전송')}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      프린터 전송
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full gap-2"
                      size="sm"
                      onClick={() => notify.info('라벨 이력을 조회합니다.', '라벨 이력')}
                    >
                      <History className="h-3.5 w-3.5" />
                      라벨 이력
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-400 text-center py-8">
                  좌측 항목을 선택하면<br />라벨 미리보기가 표시됩니다.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Print history */}
      <div>
        <h2 className="text-base font-semibold text-gray-800 mb-2">출력 이력</h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>라벨ID</TableHead>
                <TableHead>지시번호</TableHead>
                <TableHead>품목</TableHead>
                <TableHead>출력일시</TableHead>
                <TableHead>출력자</TableHead>
                <TableHead>출력수</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockPrintHistory.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-mono text-xs">{h.labelId}</TableCell>
                  <TableCell className="font-mono text-xs">{h.orderNumber}</TableCell>
                  <TableCell>{h.item}</TableCell>
                  <TableCell>
                    {format(new Date(h.printedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                  </TableCell>
                  <TableCell>{h.printedBy}</TableCell>
                  <TableCell>{h.copies}매</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
    </div>
  );
}
