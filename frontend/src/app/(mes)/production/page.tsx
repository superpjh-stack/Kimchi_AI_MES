'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useProductionPlans, useProductionResults } from '@/features/production/api';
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
import { PlanStatusBadgeComp } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import type { PlanStatus } from '@/types';

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'PLANNED', label: '계획' },
  { value: 'IN_PROGRESS', label: '진행중' },
  { value: 'COMPLETED', label: '완료' },
  { value: 'CANCELLED', label: '취소' },
];

type ActiveTab = 'plans' | 'results';

export default function ProductionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isManager } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('plans');

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const status = (searchParams.get('status') ?? '') as PlanStatus | '';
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

  const {
    data: plans,
    isLoading: plansLoading,
    isError: plansError,
    refetch: refetchPlans,
  } = useProductionPlans({ page, limit, status: status || undefined, search: search || undefined });

  const {
    data: results,
    isLoading: resultsLoading,
    isError: resultsError,
    refetch: refetchResults,
  } = useProductionResults({ page, limit, search: search || undefined });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">생산 관리</h1>
        {isManager() && (
          <Button leftIcon={<Plus className="h-4 w-4" />}>
            {activeTab === 'plans' ? '생산계획 등록' : '생산실적 등록'}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-white rounded-t-xl overflow-hidden">
        {[
          { key: 'plans', label: '생산계획' },
          { key: 'results', label: '생산실적' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as ActiveTab)}
            className={`px-6 py-3.5 text-sm font-medium border-b-2 transition-colors min-h-[44px] ${
              activeTab === tab.key
                ? 'border-brand text-brand'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-60">
          <Input
            placeholder={activeTab === 'plans' ? '계획번호, 제품 검색' : '실적번호, LOT 검색'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParams({ search });
            }}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        {activeTab === 'plans' && (
          <div className="w-40">
            <Select
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => updateParams({ status: e.target.value })}
            />
          </div>
        )}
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
      </div>

      {/* Plans tab */}
      {activeTab === 'plans' && (
        plansLoading ? (
          <SkeletonTable rows={10} cols={7} />
        ) : plansError ? (
          <ErrorState onRetry={() => refetchPlans()} />
        ) : !plans?.data.length ? (
          <EmptyState title="생산 계획이 없습니다" description="새 생산 계획을 등록해주세요." />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>계획번호</TableHead>
                    <TableHead>제품명</TableHead>
                    <TableHead>계획수량</TableHead>
                    <TableHead>계획일</TableHead>
                    <TableHead>담당자</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead>등록일</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.data.map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        {plan.planNumber}
                      </TableCell>
                      <TableCell className="font-medium">{plan.item.nameKo}</TableCell>
                      <TableCell>
                        {plan.plannedQty.toLocaleString()} {plan.item.unit}
                      </TableCell>
                      <TableCell>
                        {format(new Date(plan.plannedDate), 'yyyy.MM.dd', { locale: ko })}
                      </TableCell>
                      <TableCell>{plan.assignedOperator.name}</TableCell>
                      <TableCell>
                        <PlanStatusBadgeComp status={plan.status} />
                      </TableCell>
                      <TableCell className="text-gray-400 text-xs">
                        {format(new Date(plan.createdAt), 'yyyy.MM.dd', { locale: ko })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Pagination
              page={page}
              totalPages={plans.meta.totalPages}
              total={plans.meta.total}
              limit={limit}
              onPageChange={(p) => updateParams({ page: String(p) })}
              onLimitChange={(l) => updateParams({ limit: String(l) })}
            />
          </>
        )
      )}

      {/* Results tab */}
      {activeTab === 'results' && (
        resultsLoading ? (
          <SkeletonTable rows={10} cols={7} />
        ) : resultsError ? (
          <ErrorState onRetry={() => refetchResults()} />
        ) : !results?.data.length ? (
          <EmptyState title="생산 실적이 없습니다" description="생산 실적을 등록해주세요." />
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>실적번호</TableHead>
                    <TableHead>생산계획</TableHead>
                    <TableHead>실제생산량</TableHead>
                    <TableHead>양품수량</TableHead>
                    <TableHead>불량수량</TableHead>
                    <TableHead>LOT번호</TableHead>
                    <TableHead>생산일시</TableHead>
                    <TableHead>담당자</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.data.map((result) => (
                    <TableRow key={result.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        {result.resultNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {result.productionPlan.planNumber}
                      </TableCell>
                      <TableCell>
                        {result.actualQty.toLocaleString()}{' '}
                        {result.productionPlan.item.unit}
                      </TableCell>
                      <TableCell className="text-success font-medium">
                        {result.goodQty.toLocaleString()}
                      </TableCell>
                      <TableCell className={result.defectQty > 0 ? 'text-danger font-medium' : ''}>
                        {result.defectQty.toLocaleString()}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{result.lotNumber}</TableCell>
                      <TableCell className="text-xs">
                        {format(new Date(result.producedAt), 'yyyy.MM.dd HH:mm', {
                          locale: ko,
                        })}
                      </TableCell>
                      <TableCell>{result.operator.name}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Pagination
              page={page}
              totalPages={results.meta.totalPages}
              total={results.meta.total}
              limit={limit}
              onPageChange={(p) => updateParams({ page: String(p) })}
              onLimitChange={(l) => updateParams({ limit: String(l) })}
            />
          </>
        )
      )}
    </div>
  );
}
