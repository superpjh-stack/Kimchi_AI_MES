'use client';

import { useState, useMemo } from 'react';
import { Plus, Search, Pencil } from 'lucide-react';
import { usePartnerList } from '@/features/master/api';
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
import type { PartnerType } from '@/types';

interface MockPartner {
  id: string;
  code: string;
  name: string;
  type: PartnerType;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const mockSuppliers: MockPartner[] = [
  { id: '1', code: 'SUP-001', name: '강원신선농산', type: 'SUPPLIER', contactName: '김농산', phone: '033-123-4567', email: 'kangwon@fresh.kr', isActive: true, createdAt: '', updatedAt: '' },
  { id: '2', code: 'SUP-002', name: '의성마늘농협', type: 'SUPPLIER', contactName: '이농협', phone: '054-234-5678', email: 'uiseong@garlic.kr', isActive: true, createdAt: '', updatedAt: '' },
  { id: '3', code: 'SUP-003', name: '영양고추유통', type: 'SUPPLIER', contactName: '박유통', phone: '054-345-6789', email: 'yeongyang@chili.kr', isActive: true, createdAt: '', updatedAt: '' },
  { id: '4', code: 'CUS-001', name: '서울김치마트', type: 'CUSTOMER', contactName: '최유통', phone: '02-111-2222', email: 'seoul@kimchimart.kr', isActive: true, createdAt: '', updatedAt: '' },
  { id: '5', code: 'CUS-002', name: '부산신선식품', type: 'CUSTOMER', contactName: '정신선', phone: '051-222-3333', email: 'busan@fresh.kr', isActive: true, createdAt: '', updatedAt: '' },
  { id: '6', code: 'BOT-001', name: '신안소금협동조합', type: 'BOTH', contactName: '윤협동', phone: '061-333-4444', email: 'sinan@salt.kr', isActive: true, createdAt: '', updatedAt: '' },
];

const TYPE_OPTIONS = [
  { value: '', label: '전체 유형' },
  { value: 'SUPPLIER', label: '공급처' },
  { value: 'CUSTOMER', label: '거래처' },
  { value: 'BOTH', label: '공급/거래' },
];

function PartnerTypeBadge({ type }: { type: PartnerType }) {
  const config: Record<PartnerType, { label: string; className: string }> = {
    SUPPLIER: { label: '공급처', className: 'bg-brand-50 text-brand-700 border border-brand-200' },
    CUSTOMER: { label: '거래처', className: 'bg-blue-50 text-blue-700 border border-blue-200' },
    BOTH: { label: '공급/거래', className: 'bg-purple-50 text-purple-700 border border-purple-200' },
  };
  const { label, className } = config[type];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

interface EditPartnerForm {
  name: string;
  type: PartnerType;
  contactName: string;
  phone: string;
  email: string;
}

export default function MasterSuppliersPage() {
  const [typeFilter, setTypeFilter] = useState<PartnerType | ''>('');
  const [activeFilter, setActiveFilter] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditPartnerForm>({
    name: '', type: 'SUPPLIER', contactName: '', phone: '', email: '',
  });
  const [showAddForm, setShowAddForm] = useState(false);

  const { data, isLoading } = usePartnerList({ type: typeFilter || undefined, search: search || undefined });

  const partners = useMemo<MockPartner[]>(() => {
    const source: MockPartner[] = (data?.data ?? mockSuppliers) as MockPartner[];
    return source.filter((p) => {
      const matchType = !typeFilter || p.type === typeFilter;
      const matchActive =
        !activeFilter ||
        (activeFilter === 'active' ? p.isActive : !p.isActive);
      const matchSearch =
        !search || p.name.includes(search) || p.code.includes(search);
      return matchType && matchActive && matchSearch;
    });
  }, [data, typeFilter, activeFilter, search]);

  function startEdit(partner: MockPartner) {
    setEditingId(partner.id);
    setEditForm({
      name: partner.name,
      type: partner.type,
      contactName: partner.contactName ?? '',
      phone: partner.phone ?? '',
      email: partner.email ?? '',
    });
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">공급업체 관리</h1>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setShowAddForm((v) => !v)}
        >
          업체 등록
        </Button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">신규 업체 등록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">업체코드</label>
                <Input placeholder="예: SUP-004" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">업체명</label>
                <Input placeholder="업체명 입력" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">유형</label>
                <Select options={TYPE_OPTIONS.filter((o) => o.value)} value="" onChange={() => {}} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">담당자</label>
                <Input placeholder="담당자명" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">연락처</label>
                <Input placeholder="전화번호" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">이메일</label>
                <Input placeholder="이메일 주소" type="email" />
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
            placeholder="코드, 업체명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-36">
          <Select
            options={TYPE_OPTIONS}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as PartnerType | '')}
          />
        </div>
        <div className="w-32">
          <Select
            options={[
              { value: '', label: '전체 상태' },
              { value: 'active', label: '활성' },
              { value: 'inactive', label: '비활성' },
            ]}
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={6} cols={8} />
      ) : partners.length === 0 ? (
        <EmptyState
          title="업체가 없습니다"
          description="조건에 맞는 업체를 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>코드</TableHead>
                <TableHead>업체명</TableHead>
                <TableHead>유형</TableHead>
                <TableHead>담당자</TableHead>
                <TableHead>연락처</TableHead>
                <TableHead>이메일</TableHead>
                <TableHead>활성여부</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partners.map((partner) =>
                editingId === partner.id ? (
                  <TableRow key={partner.id} className="bg-blue-50">
                    <TableCell className="font-mono text-xs">{partner.code}</TableCell>
                    <TableCell>
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        className="h-8 w-32"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        options={TYPE_OPTIONS.filter((o) => o.value)}
                        value={editForm.type}
                        onChange={(e) => setEditForm((f) => ({ ...f, type: e.target.value as PartnerType }))}
                        className="h-8 w-28"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editForm.contactName}
                        onChange={(e) => setEditForm((f) => ({ ...f, contactName: e.target.value }))}
                        className="h-8 w-24"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editForm.phone}
                        onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                        className="h-8 w-32"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={editForm.email}
                        onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                        className="h-8 w-40"
                      />
                    </TableCell>
                    <TableCell />
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => setEditingId(null)}>저장</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>취소</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={partner.id}>
                    <TableCell className="font-mono text-xs font-medium text-gray-900">{partner.code}</TableCell>
                    <TableCell className="font-medium">{partner.name}</TableCell>
                    <TableCell><PartnerTypeBadge type={partner.type} /></TableCell>
                    <TableCell className="text-sm">{partner.contactName ?? '-'}</TableCell>
                    <TableCell className="text-sm text-gray-600">{partner.phone ?? '-'}</TableCell>
                    <TableCell className="text-sm text-gray-500">{partner.email ?? '-'}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          partner.isActive
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {partner.isActive ? '활성' : '비활성'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Pencil className="h-3 w-3" />}
                        onClick={() => startEdit(partner)}
                      >
                        수정
                      </Button>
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
