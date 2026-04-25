'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useReceivingById, useAcceptReceiving, useRejectReceiving } from '@/features/incoming/api';
import { Button } from '@/components/ui/button';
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
import { ReceivingStatusBadgeComp, InspectionResultBadgeComp } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/dialog';
import { PageLoading } from '@/components/ui/loading';
import { ErrorState } from '@/components/ui/empty-state';
import { useAuth } from '@/hooks/useAuth';

export default function IncomingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isManager } = useAuth();
  const [showAcceptDialog, setShowAcceptDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  const { data: order, isLoading, isError } = useReceivingById(params.id);
  const { mutateAsync: acceptReceiving, isPending: accepting } = useAcceptReceiving();
  const { mutateAsync: rejectReceiving, isPending: rejecting } = useRejectReceiving();

  if (isLoading) return <PageLoading />;
  if (isError || !order) return <ErrorState onRetry={() => router.back()} />;

  const canProcess = isManager() && order.status === 'INSPECTING';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              입고 상세 — {order.orderNumber}
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <ReceivingStatusBadgeComp status={order.status} />
              <span className="text-sm text-gray-400">
                {format(new Date(order.scheduledDate), 'yyyy.MM.dd 예정', { locale: ko })}
              </span>
            </div>
          </div>
        </div>

        {canProcess && (
          <div className="flex gap-2">
            <Button
              variant="danger-outline"
              leftIcon={<XCircle className="h-4 w-4" />}
              onClick={() => setShowRejectDialog(true)}
            >
              불합격 처리
            </Button>
            <Button
              variant="success"
              leftIcon={<CheckCircle className="h-4 w-4" />}
              onClick={() => setShowAcceptDialog(true)}
            >
              합격 처리
            </Button>
          </div>
        )}
      </div>

      {/* Order info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>입고 정보</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {[
                { label: '입고번호', value: order.orderNumber },
                { label: '거래처', value: order.partner.name },
                { label: '연락처', value: order.partner.phone ?? '-' },
                {
                  label: '입고 예정일',
                  value: format(new Date(order.scheduledDate), 'yyyy년 MM월 dd일', { locale: ko }),
                },
                {
                  label: '실제 입고일',
                  value: order.receivedDate
                    ? format(new Date(order.receivedDate), 'yyyy년 MM월 dd일', { locale: ko })
                    : '-',
                },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <dt className="w-28 flex-shrink-0 text-sm text-gray-500">{label}</dt>
                  <dd className="text-sm font-medium text-gray-900">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        {/* Inspection summary */}
        <Card>
          <CardHeader>
            <CardTitle>검사 결과 요약</CardTitle>
          </CardHeader>
          <CardContent>
            {order.inspections.length === 0 ? (
              <p className="text-sm text-gray-500">검사 결과가 없습니다.</p>
            ) : (
              <dl className="space-y-3">
                {order.inspections.map((inspection) => (
                  <div key={inspection.id} className="rounded-lg bg-gray-50 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        검사 #{inspection.id.slice(-6)}
                      </span>
                      <InspectionResultBadgeComp result={inspection.result} />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                      {inspection.phValue !== undefined && (
                        <span>pH: {inspection.phValue}</span>
                      )}
                      {inspection.salinityValue !== undefined && (
                        <span>염도: {inspection.salinityValue}%</span>
                      )}
                      {inspection.temperatureValue !== undefined && (
                        <span>온도: {inspection.temperatureValue}°C</span>
                      )}
                    </div>
                    {inspection.notes && (
                      <p className="mt-1.5 text-xs text-gray-500">{inspection.notes}</p>
                    )}
                  </div>
                ))}
              </dl>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Items table */}
      <Card>
        <CardHeader>
          <CardTitle>입고 품목 ({order.items.length}종)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TableContainer className="border-0 rounded-none rounded-b-xl">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>품목코드</TableHead>
                  <TableHead>품목명</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>주문수량</TableHead>
                  <TableHead>입고수량</TableHead>
                  <TableHead>LOT번호</TableHead>
                  <TableHead>유통기한</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs">{item.item.code}</TableCell>
                    <TableCell className="font-medium">{item.item.nameKo}</TableCell>
                    <TableCell>
                      {item.item.type === 'RAW_MATERIAL' ? '원재료' :
                       item.item.type === 'SUB_MATERIAL' ? '부재료' :
                       item.item.type === 'FINISHED_GOOD' ? '완제품' : '포장재'}
                    </TableCell>
                    <TableCell>
                      {item.orderedQty.toLocaleString()} {item.item.unit}
                    </TableCell>
                    <TableCell>
                      {item.receivedQty.toLocaleString()} {item.item.unit}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {item.lotNumber ?? (
                        <span className="text-gray-400">합격 후 생성</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {item.expiryDate
                        ? format(new Date(item.expiryDate), 'yyyy.MM.dd', { locale: ko })
                        : '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Confirm dialogs */}
      <ConfirmDialog
        open={showAcceptDialog}
        onClose={() => setShowAcceptDialog(false)}
        onConfirm={async () => {
          await acceptReceiving(order.id);
          setShowAcceptDialog(false);
        }}
        title="합격 처리"
        description="입고를 합격 처리하면 재고에 자동으로 반영됩니다. LOT번호가 생성됩니다. 계속하시겠습니까?"
        confirmLabel="합격 처리"
        isLoading={accepting}
      />

      <ConfirmDialog
        open={showRejectDialog}
        onClose={() => setShowRejectDialog(false)}
        onConfirm={async () => {
          await rejectReceiving({ id: order.id, reason: '검사 불합격' });
          setShowRejectDialog(false);
        }}
        title="불합격 처리"
        description="입고를 불합격 처리합니다. 이 작업은 되돌릴 수 없습니다. 계속하시겠습니까?"
        confirmLabel="불합격 처리"
        variant="danger"
        isLoading={rejecting}
      />
    </div>
  );
}
