'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useShipmentList, useConfirmShipment } from '@/features/shipment/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/loading';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { ShipmentStatusBadgeComp } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import type { ShipmentStatus } from '@/types';

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'PENDING', label: '출하대기' },
  { value: 'CONFIRMED', label: '출하확정' },
  { value: 'SHIPPED', label: '출하완료' },
  { value: 'CANCELLED', label: '취소' },
];

export default function ShipmentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isManager } = useAuth();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const status = (searchParams.get('status') ?? '') as ShipmentStatus | '';
  const [search, setSearch] = useState(searchParams.get('search') ?? '');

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

  const { data, isLoading, isError, refetch } = useShipmentList({
    page,
    limit,
    status: status || undefined,
    search: search || undefined,
  });

  const { mutateAsync: confirmShipment, isPending: confirming } = useConfirmShipment();

  const confirmingShipment = data?.data?.find((s) => s.id === confirmId);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">출하 관리</h1>
        {isManager() && (
          <Button leftIcon={<Plus className="h-4 w-4" />}>출하 등록</Button>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-60">
          <Input
            placeholder="출하번호, 거래처 검색"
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
            options={STATUS_OPTIONS}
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
        <Button variant="outline" className="h-11" onClick={() => updateParams({ search })}>
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={10} cols={8} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.data?.length ? (
        <EmptyState
          title="출하 내역이 없습니다"
          description="조건에 맞는 출하 내역을 찾을 수 없습니다."
        />
      ) : (
        <>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>출하번호</TableHead>
                  <TableHead>거래처</TableHead>
                  <TableHead>품목 수</TableHead>
                  <TableHead>총 금액</TableHead>
                  <TableHead>출하예정일</TableHead>
                  <TableHead>출하일</TableHead>
                  <TableHead>상태</TableHead>
                  {isManager() && <TableHead>액션</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((shipment) => (
                  <TableRow key={shipment.id}>
                    <TableCell className="font-mono text-xs font-medium">
                      {shipment.shipmentNumber}
                    </TableCell>
                    <TableCell className="font-medium">{shipment.partner.name}</TableCell>
                    <TableCell>{shipment.items.length}종</TableCell>
                    <TableCell className="font-medium">
                      ₩{shipment.totalAmount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {format(new Date(shipment.scheduledDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell>
                      {shipment.shippedDate
                        ? format(new Date(shipment.shippedDate), 'yyyy.MM.dd', { locale: ko })
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <ShipmentStatusBadgeComp status={shipment.status} />
                    </TableCell>
                    {isManager() && (
                      <TableCell>
                        {shipment.status === 'PENDING' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmId(shipment.id)}
                          >
                            출하 확정
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Pagination
            page={page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            limit={limit}
            onPageChange={(p) => updateParams({ page: String(p) })}
            onLimitChange={(l) => updateParams({ limit: String(l) })}
          />
        </>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        onConfirm={async () => {
          if (confirmId) {
            await confirmShipment(confirmId);
            setConfirmId(null);
          }
        }}
        title="출하 확정"
        description={`${confirmingShipment?.partner.name ?? ''} 거래처 출하를 확정합니다. FIFO 기준으로 재고가 차감됩니다. 계속하시겠습니까?`}
        confirmLabel="출하 확정"
        isLoading={confirming}
      />
    </div>
  );
}
