'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import { useAdjustStock } from '@/features/inventory/api';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

type AdjustType = 'ADD' | 'SUBTRACT' | 'CORRECTION';

interface MockAdjustHistory {
  id: string;
  adjustedAt: string;
  itemName: string;
  lotNumber: string;
  beforeQty: number;
  adjustQty: number;
  afterQty: number;
  type: AdjustType;
  reason: string;
  adjustedBy: string;
}

const mockAdjustHistory: MockAdjustHistory[] = [
  { id: '1', adjustedAt: '2026-04-24T14:00:00Z', itemName: '배추', lotNumber: 'KK-20260424-CABBAGE-001', beforeQty: 1000, adjustQty: -50, afterQty: 950, type: 'SUBTRACT', reason: '실사 결과 손상분 50kg 폐기처리', adjustedBy: '김관리' },
  { id: '2', adjustedAt: '2026-04-23T10:00:00Z', itemName: '천일염', lotNumber: 'KK-20260420-SALT-001', beforeQty: 1550, adjustQty: -50, afterQty: 1500, type: 'CORRECTION', reason: '계량 오차 정정', adjustedBy: '이매니저' },
  { id: '3', adjustedAt: '2026-04-22T16:00:00Z', itemName: '고춧가루', lotNumber: 'KK-20260423-CHILI-001', beforeQty: 290, adjustQty: 10, afterQty: 300, type: 'ADD', reason: '반품분 재입고', adjustedBy: '김관리' },
];

const ITEM_OPTIONS = [
  { value: '', label: '품목 선택' },
  { value: 'cabbage', label: '배추' },
  { value: 'garlic', label: '마늘' },
  { value: 'ginger', label: '생강' },
  { value: 'chili', label: '고춧가루' },
  { value: 'salt', label: '천일염' },
];

const ADJUST_TYPE_OPTIONS = [
  { value: '', label: '조정 유형 선택' },
  { value: 'ADD', label: '증가 (ADD)' },
  { value: 'SUBTRACT', label: '감소 (SUBTRACT)' },
  { value: 'CORRECTION', label: '정정 (CORRECTION)' },
];

function AdjustTypeBadge({ type }: { type: AdjustType }) {
  const map: Record<AdjustType, { label: string; variant: 'success' | 'danger' | 'warning' }> = {
    ADD: { label: '증가', variant: 'success' },
    SUBTRACT: { label: '감소', variant: 'danger' },
    CORRECTION: { label: '정정', variant: 'warning' },
  };
  const config = map[type];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

export default function InventoryAdjustPage() {
  const { isManager } = useAuth();
  const adjustStock = useAdjustStock();

  const [selectedItem, setSelectedItem] = useState('');
  const [adjustType, setAdjustType] = useState<AdjustType | ''>('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const canSubmit = isManager();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selectedItem) { setFormError('품목을 선택해주세요.'); return; }
    if (!adjustType) { setFormError('조정 유형을 선택해주세요.'); return; }
    if (!quantity || Number(quantity) <= 0) { setFormError('유효한 조정 수량을 입력해주세요.'); return; }
    if (reason.trim().length < 10) { setFormError('조정 사유를 10자 이상 입력해주세요.'); return; }

    adjustStock.mutate({
      inventoryId: selectedItem,
      adjustmentType: adjustType as AdjustType,
      quantity: Number(quantity),
      reason: reason.trim(),
      adjustedBy: 'current-user',
    }, {
      onSuccess: () => {
        setSelectedItem('');
        setAdjustType('');
        setQuantity('');
        setReason('');
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">재고 조정</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Adjustment form */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>조정 등록</CardTitle>
          </CardHeader>
          <CardContent>
            {!canSubmit && (
              <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700">
                관리자/매니저 권한 필요 — 조회만 가능합니다.
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <Select
                label="품목"
                options={ITEM_OPTIONS}
                value={selectedItem}
                onChange={(e) => setSelectedItem(e.target.value)}
                disabled={!canSubmit}
                required
              />
              <Select
                label="조정 유형"
                options={ADJUST_TYPE_OPTIONS}
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value as AdjustType | '')}
                disabled={!canSubmit}
                required
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  조정 수량 <span className="text-brand">*</span>
                </label>
                <Input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="수량 입력"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  disabled={!canSubmit}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  조정 사유 <span className="text-brand">*</span>
                </label>
                <textarea
                  className={twMerge(
                    'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 resize-none',
                    'focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent',
                    'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed',
                    'transition-all duration-150 min-h-[88px]'
                  )}
                  placeholder="조정 사유를 10자 이상 입력해주세요"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  disabled={!canSubmit}
                />
                <p className="mt-1 text-xs text-gray-400">{reason.length}자 (최소 10자)</p>
              </div>
              {formError && (
                <p className="text-xs text-red-500">{formError}</p>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={!canSubmit || adjustStock.isPending}
              >
                {adjustStock.isPending ? '처리 중...' : '조정 등록'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Adjustment history */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>조정 이력</CardTitle>
            </CardHeader>
            <CardContent className="p-0 pb-2">
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>조정일시</TableHead>
                      <TableHead>품목명</TableHead>
                      <TableHead>LOT번호</TableHead>
                      <TableHead className="text-right">조정전</TableHead>
                      <TableHead className="text-right">조정량</TableHead>
                      <TableHead className="text-right">조정후</TableHead>
                      <TableHead>유형</TableHead>
                      <TableHead>사유</TableHead>
                      <TableHead>처리자</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAdjustHistory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-xs text-gray-500 whitespace-nowrap">
                          {format(new Date(item.adjustedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                        </TableCell>
                        <TableCell className="font-medium">{item.itemName}</TableCell>
                        <TableCell className="font-mono text-xs text-gray-700">
                          {item.lotNumber}
                        </TableCell>
                        <TableCell className="text-right">{item.beforeQty.toLocaleString()}</TableCell>
                        <TableCell className={twMerge(
                          'text-right font-semibold',
                          item.adjustQty > 0 ? 'text-green-600' : 'text-red-500'
                        )}>
                          {item.adjustQty > 0 ? `+${item.adjustQty}` : item.adjustQty}
                        </TableCell>
                        <TableCell className="text-right font-medium">{item.afterQty.toLocaleString()}</TableCell>
                        <TableCell>
                          <AdjustTypeBadge type={item.type} />
                        </TableCell>
                        <TableCell className="text-sm text-gray-600 max-w-[180px] truncate" title={item.reason}>
                          {item.reason}
                        </TableCell>
                        <TableCell className="text-gray-600">{item.adjustedBy}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
