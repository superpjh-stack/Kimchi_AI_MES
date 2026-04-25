'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useReceivingList } from '@/features/incoming/api';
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
import { ReceivingStatusBadgeComp } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import type { ReceivingStatus } from '@/types';

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'PENDING', label: '입고대기' },
  { value: 'INSPECTING', label: '검사중' },
  { value: 'ACCEPTED', label: '합격' },
  { value: 'REJECTED', label: '불합격' },
];

export default function IncomingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isManager } = useAuth();

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const status = (searchParams.get('status') ?? '') as ReceivingStatus | '';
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

  const { data, isLoading, isError, refetch } = useReceivingList({
    page,
    limit,
    status: status || undefined,
    search: search || undefined,
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">입고 검사 관리</h1>
        {isManager() && (
          <Button leftIcon={<Plus className="h-4 w-4" />}>
            입고 등록
          </Button>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-64">
          <Input
            placeholder="입고번호, 거래처 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ search });
            }}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <Select
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => updateParams({ status: e.target.value })}
          />
        </div>
        <div className="flex gap-2">
          <Input
            type="date"
            className="w-40"
            value={searchParams.get('startDate') ?? ''}
            onChange={(e) => updateParams({ startDate: e.target.value })}
          />
          <span className="flex items-center text-gray-400 text-sm">~</span>
          <Input
            type="date"
            className="w-40"
            value={searchParams.get('endDate') ?? ''}
            onChange={(e) => updateParams({ endDate: e.target.value })}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => updateParams({ search, status })}
          className="h-11"
        >
          조회
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={10} cols={7} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.data?.length ? (
        <EmptyState
          title="입고 내역이 없습니다"
          description="조건에 맞는 입고 내역을 찾을 수 없습니다."
        />
      ) : (
        <>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>입고번호</TableHead>
                  <TableHead>거래처</TableHead>
                  <TableHead>품목 수</TableHead>
                  <TableHead>입고일</TableHead>
                  <TableHead>예정일</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs font-medium text-gray-900">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell className="font-medium">{order.partner.name}</TableCell>
                    <TableCell>{order.items.length}종</TableCell>
                    <TableCell>
                      {order.receivedDate
                        ? format(new Date(order.receivedDate), 'yyyy.MM.dd', { locale: ko })
                        : '-'}
                    </TableCell>
                    <TableCell>
                      {format(new Date(order.scheduledDate), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell>
                      <ReceivingStatusBadgeComp status={order.status} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/incoming/${order.id}`)}
                      >
                        상세보기
                      </Button>
                    </TableCell>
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
            onPageChange={(p) =>
              updateParams({ page: String(p) })
            }
            onLimitChange={(l) =>
              updateParams({ limit: String(l) })
            }
          />
        </>
      )}
    </div>
  );
}
