'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, SlidersHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useInventoryList, useInventoryStats } from '@/features/inventory/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable, KpiCardSkeleton } from '@/components/ui/loading';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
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
import { StockStatusBadgeComp } from '@/components/ui/badge';
import { Warehouse, PackageX, Truck } from 'lucide-react';
import type { ItemType } from '@/types';

const ITEM_TYPE_OPTIONS = [
  { value: '', label: '전체 유형' },
  { value: 'RAW_MATERIAL', label: '원재료' },
  { value: 'SUB_MATERIAL', label: '부재료' },
  { value: 'FINISHED_GOOD', label: '완제품' },
  { value: 'PACKAGING', label: '포장재' },
];

const ITEM_TYPE_LABELS: Record<string, string> = {
  RAW_MATERIAL: '원재료',
  SUB_MATERIAL: '부재료',
  FINISHED_GOOD: '완제품',
  PACKAGING: '포장재',
};

export default function InventoryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const itemType = (searchParams.get('itemType') ?? '') as ItemType | '';
  const lowStockOnly = searchParams.get('lowStockOnly') === 'true';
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

  const { data, isLoading, isError, refetch } = useInventoryList({
    page,
    limit,
    itemType: itemType || undefined,
    lowStockOnly,
    search: search || undefined,
  });

  const { data: stats, isLoading: statsLoading } = useInventoryStats();

  return (
    <div className="space-y-4">
      {/* Header */}
      <h1 className="text-2xl font-bold text-gray-900">재고 현황</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statsLoading ? (
          Array.from({ length: 3 }).map((_, i) => <KpiCardSkeleton key={i} />)
        ) : (
          <>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-xl bg-brand-50 p-3">
                  <Warehouse className="h-5 w-5 text-brand" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">총 재고 종류</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {(stats?.totalTypes ?? 0).toLocaleString()}종
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-xl bg-blue-50 p-3">
                  <Truck className="h-5 w-5 text-info" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">입고 예정</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {(stats?.pendingInbound ?? 0).toLocaleString()}건
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card
              className={
                (stats?.lowStockCount ?? 0) > 0 ? 'border-danger ring-1 ring-danger' : ''
              }
            >
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-xl bg-red-50 p-3">
                  <PackageX className="h-5 w-5 text-danger" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">부족 품목</p>
                  <p className="text-2xl font-bold text-danger">
                    {(stats?.lowStockCount ?? 0).toLocaleString()}종
                  </p>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-60">
          <Input
            placeholder="품목명 검색"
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
            options={ITEM_TYPE_OPTIONS}
            value={itemType}
            onChange={(e) => updateParams({ itemType: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) =>
              updateParams({ lowStockOnly: e.target.checked ? 'true' : '' })
            }
            className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand cursor-pointer"
          />
          <span className="text-sm text-gray-700 font-medium">부족재고만 보기</span>
        </label>
        <Button variant="outline" className="h-11" leftIcon={<SlidersHorizontal className="h-4 w-4" />}>
          필터 초기화
        </Button>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={10} cols={7} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.data?.length ? (
        <EmptyState
          title="재고 품목이 없습니다"
          description="조건에 맞는 재고 품목을 찾을 수 없습니다."
        />
      ) : (
        <>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>품목명</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>LOT 수</TableHead>
                  <TableHead>현재고</TableHead>
                  <TableHead>가용재고</TableHead>
                  <TableHead>최근 유통기한</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.data.map((inv) => (
                  <TableRow key={inv.itemId}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900">{inv.item.nameKo}</p>
                        <p className="text-xs text-gray-400">{inv.item.code}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-gray-500">
                        {ITEM_TYPE_LABELS[inv.item.type] ?? inv.item.type}
                      </span>
                    </TableCell>
                    <TableCell>{inv.totalLots}개</TableCell>
                    <TableCell>
                      <span className="font-medium text-gray-900">
                        {inv.totalQty.toLocaleString()}
                      </span>
                      <span className="text-xs text-gray-400 ml-1">{inv.item.unit}</span>
                    </TableCell>
                    <TableCell>
                      {inv.availableQty.toLocaleString()}{' '}
                      <span className="text-xs text-gray-400">{inv.item.unit}</span>
                    </TableCell>
                    <TableCell>
                      {inv.nearestExpiry
                        ? format(new Date(inv.nearestExpiry), 'yyyy.MM.dd', { locale: ko })
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <StockStatusBadgeComp status={inv.status} />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm">
                        재고조정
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
            onPageChange={(p) => updateParams({ page: String(p) })}
            onLimitChange={(l) => updateParams({ limit: String(l) })}
          />
        </>
      )}
    </div>
  );
}
