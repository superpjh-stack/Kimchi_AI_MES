'use client';

import { useState, useMemo } from 'react';
import { Plus, Search, Pencil, UserX, Users, UserCheck, UserMinus, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useUserList, useUpdateUser } from '@/features/admin/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SkeletonTable } from '@/components/ui/loading';
import { EmptyState } from '@/components/ui/empty-state';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole, User } from '@/types';

const mockUsers = [
  { id: '1', name: '김관리', email: 'admin@kkotsuni.com', role: 'ADMIN' as UserRole, department: '경영지원팀', lastLoginAt: '2026-04-25T08:00:00Z', isActive: true, createdAt: '', updatedAt: '' },
  { id: '2', name: '이공장장', email: 'manager@kkotsuni.com', role: 'MANAGER' as UserRole, department: '생산부', lastLoginAt: '2026-04-25T07:30:00Z', isActive: true, createdAt: '', updatedAt: '' },
  { id: '3', name: '박품질', email: 'quality@kkotsuni.com', role: 'QUALITY_MANAGER' as UserRole, department: '품질관리팀', lastLoginAt: '2026-04-24T17:00:00Z', isActive: true, createdAt: '', updatedAt: '' },
  { id: '4', name: '최작업자', email: 'operator@kkotsuni.com', role: 'OPERATOR' as UserRole, department: '생산부', lastLoginAt: '2026-04-25T06:00:00Z', isActive: true, createdAt: '', updatedAt: '' },
  { id: '5', name: '정검사원', email: 'inspector1@kkotsuni.com', role: 'QUALITY_MANAGER' as UserRole, department: '품질관리팀', lastLoginAt: '2026-04-24T16:00:00Z', isActive: true, createdAt: '', updatedAt: '' },
  { id: '6', name: '홍물류', email: 'logistics@kkotsuni.com', role: 'OPERATOR' as UserRole, department: '물류팀', lastLoginAt: '2026-04-23T15:00:00Z', isActive: false, createdAt: '', updatedAt: '' },
];

const ROLE_OPTIONS = [
  { value: '', label: '전체 역할' },
  { value: 'ADMIN', label: '관리자' },
  { value: 'MANAGER', label: '공장장' },
  { value: 'QUALITY_MANAGER', label: '품질담당' },
  { value: 'OPERATOR', label: '작업자' },
];

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'active', label: '활성' },
  { value: 'inactive', label: '비활성' },
];

function RoleBadge({ role }: { role: UserRole }) {
  const config: Record<UserRole, { label: string; className: string }> = {
    ADMIN: { label: '관리자', className: 'bg-brand-50 text-brand-700 border border-brand-200' },
    MANAGER: { label: '공장장', className: 'bg-blue-50 text-blue-700 border border-blue-200' },
    QUALITY_MANAGER: { label: '품질담당', className: 'bg-green-50 text-green-700 border border-green-200' },
    OPERATOR: { label: '작업자', className: 'bg-gray-100 text-gray-700 border border-gray-200' },
  };
  const { label, className } = config[role] ?? config.OPERATOR;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

interface EditForm {
  name: string;
  role: UserRole;
  department: string;
}

export default function AdminUsersPage() {
  const { isAdmin } = useAuth();
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ name: '', role: 'OPERATOR', department: '' });
  const [showAddForm, setShowAddForm] = useState(false);

  const { data, isLoading, isError } = useUserList({ role: roleFilter || undefined, search: search || undefined });
  const updateUser = useUpdateUser();

  const users = useMemo(() => {
    const source = data?.data ?? mockUsers;
    return source.filter((u) => {
      const matchRole = !roleFilter || u.role === roleFilter;
      const matchStatus =
        !statusFilter ||
        (statusFilter === 'active' ? u.isActive : !u.isActive);
      const matchSearch =
        !search ||
        u.name.includes(search) ||
        u.email.includes(search);
      return matchRole && matchStatus && matchSearch;
    });
  }, [data, roleFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const source = data?.data ?? mockUsers;
    return {
      total: source.length,
      active: source.filter((u) => u.isActive).length,
      inactive: source.filter((u) => !u.isActive).length,
      byRole: {
        ADMIN: source.filter((u) => u.role === 'ADMIN').length,
        MANAGER: source.filter((u) => u.role === 'MANAGER').length,
        QUALITY_MANAGER: source.filter((u) => u.role === 'QUALITY_MANAGER').length,
        OPERATOR: source.filter((u) => u.role === 'OPERATOR').length,
      },
    };
  }, [data]);

  function startEdit(user: User) {
    setEditingId(user.id);
    setEditForm({ name: user.name, role: user.role, department: user.department ?? '' });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  function saveEdit(id: string) {
    updateUser.mutate({ id, ...editForm });
    setEditingId(null);
  }

  if (!isAdmin()) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center text-gray-500">
          <ShieldCheck className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p className="text-lg font-medium">접근 권한이 없습니다</p>
          <p className="text-sm mt-1">관리자(ADMIN) 역할이 필요합니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">사용자 관리</h1>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setShowAddForm((v) => !v)}
        >
          사용자 등록
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gray-100">
                <Users className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">전체 사용자</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-50">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">활성 사용자</p>
                <p className="text-2xl font-bold text-green-700">{stats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-50">
                <UserMinus className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <p className="text-xs text-gray-500">비활성 사용자</p>
                <p className="text-2xl font-bold text-red-600">{stats.inactive}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-gray-500 mb-1">역할별 분포</p>
            <div className="space-y-0.5 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">관리자</span>
                <span className="font-medium">{stats.byRole.ADMIN}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">공장장</span>
                <span className="font-medium">{stats.byRole.MANAGER}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">품질담당</span>
                <span className="font-medium">{stats.byRole.QUALITY_MANAGER}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">작업자</span>
                <span className="font-medium">{stats.byRole.OPERATOR}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">신규 사용자 등록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">이름</label>
                <Input placeholder="이름 입력" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">이메일</label>
                <Input placeholder="이메일 입력" type="email" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">역할</label>
                <Select
                  options={ROLE_OPTIONS.filter((o) => o.value)}
                  value=""
                  onChange={() => {}}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">부서</label>
                <Input placeholder="부서 입력" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button size="sm">저장</Button>
              <Button size="sm" variant="outline" onClick={() => setShowAddForm(false)}>취소</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-56">
          <Input
            placeholder="이름, 이메일 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-36">
          <Select
            options={ROLE_OPTIONS}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | '')}
          />
        </div>
        <div className="w-32">
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : isError || !data ? (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead>역할</TableHead>
                <TableHead>부서</TableHead>
                <TableHead>마지막 로그인</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) =>
                editingId === user.id ? (
                  <TableRow key={user.id} className="bg-blue-50">
                    <TableCell>
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        className="h-8 w-32"
                      />
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{user.email}</TableCell>
                    <TableCell>
                      <Select
                        options={ROLE_OPTIONS.filter((o) => o.value)}
                        value={editForm.role}
                        onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                        className="h-8 w-36"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editForm.department}
                        onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
                        className="h-8 w-28"
                      />
                    </TableCell>
                    <TableCell colSpan={2} />
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => saveEdit(user.id)}>저장</Button>
                        <Button size="sm" variant="outline" onClick={cancelEdit}>취소</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-sm text-gray-500">{user.email}</TableCell>
                    <TableCell><RoleBadge role={user.role} /></TableCell>
                    <TableCell className="text-sm">{user.department ?? '-'}</TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {user.lastLoginAt
                        ? format(new Date(user.lastLoginAt), 'yyyy.MM.dd HH:mm', { locale: ko })
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          user.isActive
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {user.isActive ? '활성' : '비활성'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Pencil className="h-3 w-3" />}
                          onClick={() => startEdit(user)}
                        >
                          수정
                        </Button>
                        {user.isActive && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                            leftIcon={<UserX className="h-3 w-3" />}
                          >
                            비활성화
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </TableContainer>
      ) : users.length === 0 ? (
        <EmptyState
          title="사용자가 없습니다"
          description="조건에 맞는 사용자를 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead>역할</TableHead>
                <TableHead>부서</TableHead>
                <TableHead>마지막 로그인</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) =>
                editingId === user.id ? (
                  <TableRow key={user.id} className="bg-blue-50">
                    <TableCell>
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        className="h-8 w-32"
                      />
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">{user.email}</TableCell>
                    <TableCell>
                      <Select
                        options={ROLE_OPTIONS.filter((o) => o.value)}
                        value={editForm.role}
                        onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                        className="h-8 w-36"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editForm.department}
                        onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
                        className="h-8 w-28"
                      />
                    </TableCell>
                    <TableCell colSpan={2} />
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => saveEdit(user.id)}>저장</Button>
                        <Button size="sm" variant="outline" onClick={cancelEdit}>취소</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-sm text-gray-500">{user.email}</TableCell>
                    <TableCell><RoleBadge role={user.role} /></TableCell>
                    <TableCell className="text-sm">{user.department ?? '-'}</TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {user.lastLoginAt
                        ? format(new Date(user.lastLoginAt), 'yyyy.MM.dd HH:mm', { locale: ko })
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          user.isActive
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {user.isActive ? '활성' : '비활성'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Pencil className="h-3 w-3" />}
                          onClick={() => startEdit(user)}
                        >
                          수정
                        </Button>
                        {user.isActive && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                            leftIcon={<UserX className="h-3 w-3" />}
                          >
                            비활성화
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </div>
  );
}
