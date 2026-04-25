'use client';

import { useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Plus, Search, Shield, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useQualityList, useHaccpSummary } from '@/features/quality/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Pagination } from '@/components/ui/pagination';
import { SkeletonTable } from '@/components/ui/loading';
import { EmptyState, ErrorState } from '@/components/ui/empty-state';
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
import { InspectionResultBadgeComp, Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import type { InspectionType, QualityResult } from '@/types';

const INSPECTION_TYPE_OPTIONS = [
  { value: '', label: '전체 유형' },
  { value: 'INCOMING', label: '입고검사' },
  { value: 'IN_PROCESS', label: '공정검사' },
  { value: 'FINAL', label: '최종검사' },
  { value: 'HACCP', label: 'HACCP' },
];

const RESULT_OPTIONS = [
  { value: '', label: '전체 결과' },
  { value: 'PASS', label: 'PASS' },
  { value: 'FAIL', label: 'FAIL' },
  { value: 'CONDITIONAL', label: '조건부' },
];

const INSPECTION_TYPE_LABELS: Record<string, string> = {
  INCOMING: '입고검사',
  IN_PROCESS: '공정검사',
  FINAL: '최종검사',
  HACCP: 'HACCP',
};

const CCP_STATUS_CONFIG = {
  COMPLIANT: { label: '적합', variant: 'success' as const, Icon: CheckCircle2, color: '#16A34A' },
  DEVIATION: { label: '편차', variant: 'warning' as const, Icon: AlertCircle, color: '#D97706' },
  CRITICAL_DEVIATION: {
    label: '긴급편차',
    variant: 'danger' as const,
    Icon: XCircle,
    color: '#DC2626',
  },
};

type ActiveTab = 'quality' | 'haccp';

export default function QualityPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isQualityManager } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('quality');

  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 20);
  const inspectionType = (searchParams.get('type') ?? '') as InspectionType | '';
  const result = (searchParams.get('result') ?? '') as QualityResult | '';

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
    data: qualityList,
    isLoading: qualityLoading,
    isError: qualityError,
    refetch: refetchQuality,
  } = useQualityList({
    page,
    limit,
    inspectionType: inspectionType || undefined,
    result: result || undefined,
  });

  const { data: haccpData, isLoading: haccpLoading } = useHaccpSummary();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">품질 검사</h1>
        {isQualityManager() && (
          <Button leftIcon={<Plus className="h-4 w-4" />}>검사 등록</Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-white rounded-t-xl overflow-hidden">
        {[
          { key: 'quality', label: '품질검사' },
          { key: 'haccp', label: 'HACCP CCP 모니터링' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as ActiveTab)}
            className={`px-6 py-3.5 text-sm font-medium border-b-2 transition-colors min-h-[44px] flex items-center gap-2 ${
              activeTab === tab.key
                ? 'border-brand text-brand'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.key === 'haccp' && <Shield className="h-4 w-4" />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quality tab */}
      {activeTab === 'quality' && (
        <>
          <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
            <div className="w-56">
              <Input
                placeholder="LOT번호 검색"
                leftElement={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-36">
              <Select
                options={INSPECTION_TYPE_OPTIONS}
                value={inspectionType}
                onChange={(e) => updateParams({ type: e.target.value })}
              />
            </div>
            <div className="w-32">
              <Select
                options={RESULT_OPTIONS}
                value={result}
                onChange={(e) => updateParams({ result: e.target.value })}
              />
            </div>
          </div>

          {qualityLoading ? (
            <SkeletonTable rows={10} cols={7} />
          ) : qualityError ? (
            <ErrorState onRetry={() => refetchQuality()} />
          ) : !qualityList?.data.length ? (
            <EmptyState title="검사 내역이 없습니다" description="품질 검사 내역이 없습니다." />
          ) : (
            <>
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>검사ID</TableHead>
                      <TableHead>LOT번호</TableHead>
                      <TableHead>검사유형</TableHead>
                      <TableHead>pH</TableHead>
                      <TableHead>염도(%)</TableHead>
                      <TableHead>온도(°C)</TableHead>
                      <TableHead>판정</TableHead>
                      <TableHead>검사일시</TableHead>
                      <TableHead>검사자</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {qualityList.data.map((inspection) => (
                      <TableRow key={inspection.id}>
                        <TableCell className="font-mono text-xs">
                          {inspection.inspectionId}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-medium">
                          {inspection.lotNumber}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-gray-500">
                            {INSPECTION_TYPE_LABELS[inspection.inspectionType] ??
                              inspection.inspectionType}
                          </span>
                        </TableCell>
                        <TableCell>
                          {inspection.phValue !== undefined ? (
                            <span
                              className={
                                inspection.phValue >= 4.2 && inspection.phValue <= 4.8
                                  ? 'text-success font-medium'
                                  : 'text-danger font-medium'
                              }
                            >
                              {inspection.phValue}
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          {inspection.salinityValue !== undefined ? (
                            <span
                              className={
                                inspection.salinityValue >= 1.5 &&
                                inspection.salinityValue <= 3.0
                                  ? 'text-success font-medium'
                                  : 'text-danger font-medium'
                              }
                            >
                              {inspection.salinityValue}
                            </span>
                          ) : '-'}
                        </TableCell>
                        <TableCell>
                          {inspection.temperatureValue !== undefined
                            ? `${inspection.temperatureValue}°C`
                            : '-'}
                        </TableCell>
                        <TableCell>
                          <InspectionResultBadgeComp result={inspection.overallResult} />
                        </TableCell>
                        <TableCell className="text-xs">
                          {format(new Date(inspection.inspectedAt), 'MM/dd HH:mm', {
                            locale: ko,
                          })}
                        </TableCell>
                        <TableCell>{inspection.inspector.name}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Pagination
                page={page}
                totalPages={qualityList.meta.totalPages}
                total={qualityList.meta.total}
                limit={limit}
                onPageChange={(p) => updateParams({ page: String(p) })}
                onLimitChange={(l) => updateParams({ limit: String(l) })}
              />
            </>
          )}
        </>
      )}

      {/* HACCP tab */}
      {activeTab === 'haccp' && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-700">
            <Shield className="h-4 w-4 inline-block mr-1.5 mb-0.5" />
            HACCP CCP(중요관리점) 모니터링 — 김치 제조 공정의 4대 CCP를 실시간으로 추적합니다.
          </div>

          {haccpLoading ? (
            <SkeletonTable rows={4} cols={6} />
          ) : !haccpData?.length ? (
            <EmptyState title="HACCP 데이터가 없습니다" />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {haccpData.map((ccp) => {
                const config = CCP_STATUS_CONFIG[ccp.status];
                const Icon = config.Icon;
                return (
                  <Card key={ccp.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-gray-400">
                            {ccp.ccpCode}
                          </span>
                          <CardTitle className="text-base">{ccp.name}</CardTitle>
                        </div>
                        <Badge variant={config.variant} dot>
                          {config.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-gray-500">기준 한계값</dt>
                          <dd className="font-medium text-gray-900">{ccp.criticalLimit}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-gray-500">모니터링 주기</dt>
                          <dd className="text-gray-700">{ccp.monitoringFrequency}</dd>
                        </div>
                        {ccp.lastValue !== undefined && (
                          <div className="flex justify-between">
                            <dt className="text-gray-500">최근 측정값</dt>
                            <dd className="font-semibold" style={{ color: config.color }}>
                              {ccp.lastValue}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <dt className="text-gray-500">적합률</dt>
                          <dd>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden w-20">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${ccp.complianceRate}%`,
                                    backgroundColor: config.color,
                                  }}
                                />
                              </div>
                              <span className="font-semibold text-sm" style={{ color: config.color }}>
                                {ccp.complianceRate.toFixed(1)}%
                              </span>
                            </div>
                          </dd>
                        </div>
                        {ccp.lastInspectedAt && (
                          <div className="flex justify-between">
                            <dt className="text-gray-500">최근 검사</dt>
                            <dd className="text-xs text-gray-400">
                              {format(new Date(ccp.lastInspectedAt), 'MM/dd HH:mm', {
                                locale: ko,
                              })}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
