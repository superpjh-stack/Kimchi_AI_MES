'use client';

import { Info } from 'lucide-react';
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

type PermissionLevel = '쓰기' | '읽기' | '없음';
type Role = 'ADMIN' | 'MANAGER' | 'QUALITY_MANAGER' | 'OPERATOR';

const ROLES: { key: Role; label: string }[] = [
  { key: 'ADMIN', label: '관리자' },
  { key: 'MANAGER', label: '공장장' },
  { key: 'QUALITY_MANAGER', label: '품질담당' },
  { key: 'OPERATOR', label: '작업자' },
];

const permissions: Record<string, Record<Role, PermissionLevel>> = {
  'AI대시보드': { ADMIN: '쓰기', MANAGER: '읽기', QUALITY_MANAGER: '읽기', OPERATOR: '읽기' },
  '원재료관리': { ADMIN: '쓰기', MANAGER: '쓰기', QUALITY_MANAGER: '쓰기', OPERATOR: '읽기' },
  '숙성발효관리': { ADMIN: '쓰기', MANAGER: '쓰기', QUALITY_MANAGER: '읽기', OPERATOR: '쓰기' },
  '포장출하관리': { ADMIN: '쓰기', MANAGER: '쓰기', QUALITY_MANAGER: '읽기', OPERATOR: '읽기' },
  '공정관리': { ADMIN: '쓰기', MANAGER: '쓰기', QUALITY_MANAGER: '쓰기', OPERATOR: '쓰기' },
  '사용자/시스템관리': { ADMIN: '쓰기', MANAGER: '없음', QUALITY_MANAGER: '없음', OPERATOR: '없음' },
  '기준정보관리': { ADMIN: '쓰기', MANAGER: '읽기', QUALITY_MANAGER: '읽기', OPERATOR: '읽기' },
  '데이터허브': { ADMIN: '쓰기', MANAGER: '읽기', QUALITY_MANAGER: '읽기', OPERATOR: '없음' },
  'AI Agent': { ADMIN: '쓰기', MANAGER: '읽기', QUALITY_MANAGER: '읽기', OPERATOR: '읽기' },
  'KPI관리': { ADMIN: '쓰기', MANAGER: '읽기', QUALITY_MANAGER: '읽기', OPERATOR: '없음' },
};

const roleDescriptions: Record<Role, string> = {
  ADMIN: '시스템 전체 접근 및 관리 권한',
  MANAGER: '생산 및 품질 관리 권한, 출하 승인 가능',
  QUALITY_MANAGER: '품질 검사 및 HACCP 관리 전담',
  OPERATOR: '생산 실적 입력 및 조회 권한',
};

function PermissionBadge({ level }: { level: PermissionLevel }) {
  if (level === '쓰기') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700 border border-green-200">
        쓰기
      </span>
    );
  }
  if (level === '읽기') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
        읽기
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-400 border border-gray-200">
      -
    </span>
  );
}

export default function AdminRolesPage() {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">역할 및 권한 관리</h1>
      </div>

      {/* Notice */}
      <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
        <Info className="h-4 w-4 shrink-0" />
        <span>권한 설정은 시스템 관리자만 변경 가능합니다</span>
      </div>

      {/* Permission matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">메뉴별 권한 매트릭스</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-48">메뉴 그룹</TableHead>
                  {ROLES.map((r) => (
                    <TableHead key={r.key} className="text-center">
                      {r.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(permissions).map(([menu, roleMap]) => (
                  <TableRow key={menu}>
                    <TableCell className="font-medium text-sm">{menu}</TableCell>
                    {ROLES.map((r) => (
                      <TableCell key={r.key} className="text-center">
                        <PermissionBadge level={roleMap[r.key]} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Role descriptions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">역할 설명</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ROLES.map((r) => (
              <div
                key={r.key}
                className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100"
              >
                <div className="shrink-0 mt-0.5">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      r.key === 'ADMIN'
                        ? 'bg-brand-50 text-brand-700 border border-brand-200'
                        : r.key === 'MANAGER'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : r.key === 'QUALITY_MANAGER'
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-gray-100 text-gray-700 border border-gray-200'
                    }`}
                  >
                    {r.label}
                  </span>
                </div>
                <p className="text-sm text-gray-600">{roleDescriptions[r.key]}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
