'use client';

import { useState, useMemo } from 'react';
import { Plus, Search, Pencil } from 'lucide-react';
import { useItemList } from '@/features/master/api';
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
import type { ItemType, ItemUnit } from '@/types';

interface MockItem {
  id: string;
  code: string;
  name: string;
  nameKo?: string;
  type: ItemType;
  unit: ItemUnit;
  standardPrice: number;
  minStock: number;
  maxStock: number;
  shelfLifeDays: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const mockItems: MockItem[] = [
  { id: '1', code: 'RM-001', name: '배추', nameKo: '배추', type: 'RAW_MATERIAL', unit: 'KG', standardPrice: 800, minStock: 500, maxStock: 5000, shelfLifeDays: 30, isActive: true, createdAt: '', updatedAt: '' },
  { id: '2', code: 'RM-002', name: '고춧가루', nameKo: '고춧가루', type: 'RAW_MATERIAL', unit: 'KG', standardPrice: 12000, minStock: 200, maxStock: 1000, shelfLifeDays: 365, isActive: true, createdAt: '', updatedAt: '' },
  { id: '3', code: 'RM-003', name: '마늘', nameKo: '마늘', type: 'RAW_MATERIAL', unit: 'KG', standardPrice: 5000, minStock: 100, maxStock: 500, shelfLifeDays: 60, isActive: true, createdAt: '', updatedAt: '' },
  { id: '4', code: 'RM-004', name: '천일염', nameKo: '천일염', type: 'RAW_MATERIAL', unit: 'KG', standardPrice: 800, minStock: 200, maxStock: 3000, shelfLifeDays: 1825, isActive: true, createdAt: '', updatedAt: '' },
  { id: '5', code: 'FG-001', name: '포기김치(5kg)', nameKo: '포기김치(5kg)', type: 'FINISHED_GOOD', unit: 'EA', standardPrice: 35000, minStock: 100, maxStock: 1000, shelfLifeDays: 60, isActive: true, createdAt: '', updatedAt: '' },
  { id: '6', code: 'FG-002', name: '깍두기(3kg)', nameKo: '깍두기(3kg)', type: 'FINISHED_GOOD', unit: 'EA', standardPrice: 18000, minStock: 50, maxStock: 500, shelfLifeDays: 45, isActive: true, createdAt: '', updatedAt: '' },
  { id: '7', code: 'PK-001', name: '포장용기(5kg)', nameKo: '포장용기(5kg)', type: 'PACKAGING', unit: 'EA', standardPrice: 500, minStock: 1000, maxStock: 10000, shelfLifeDays: 3650, isActive: true, createdAt: '', updatedAt: '' },
];

const TYPE_OPTIONS = [
  { value: '', label: '전체 유형' },
  { value: 'RAW_MATERIAL', label: '원재료' },
  { value: 'SUB_MATERIAL', label: '부재료' },
  { value: 'FINISHED_GOOD', label: '완제품' },
  { value: 'PACKAGING', label: '포장재' },
];

function ItemTypeBadge({ type }: { type: ItemType }) {
  const config: Record<ItemType, { label: string; className: string }> = {
    RAW_MATERIAL: { label: '원재료', className: 'bg-amber-50 text-amber-800 border border-amber-200' },
    SUB_MATERIAL: { label: '부재료', className: 'bg-orange-50 text-orange-700 border border-orange-200' },
    FINISHED_GOOD: { label: '완제품', className: 'bg-brand-50 text-brand-700 border border-brand-200' },
    PACKAGING: { label: '포장재', className: 'bg-gray-100 text-gray-600 border border-gray-200' },
  };
  const { label, className } = config[type] ?? config.PACKAGING;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

interface EditItemForm {
  name: string;
  type: ItemType;
  unit: ItemUnit;
  standardPrice: string;
  minStock: string;
  maxStock: string;
  shelfLifeDays: string;
}

const UNIT_OPTIONS = [
  { value: 'KG', label: 'KG' },
  { value: 'G', label: 'G' },
  { value: 'L', label: 'L' },
  { value: 'ML', label: 'ML' },
  { value: 'EA', label: 'EA' },
  { value: 'BOX', label: 'BOX' },
  { value: 'PACK', label: 'PACK' },
];

export default function MasterItemsPage() {
  const [typeFilter, setTypeFilter] = useState<ItemType | ''>('');
  const [activeFilter, setActiveFilter] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditItemForm>({
    name: '', type: 'RAW_MATERIAL', unit: 'KG',
    standardPrice: '', minStock: '', maxStock: '', shelfLifeDays: '',
  });
  const [showAddForm, setShowAddForm] = useState(false);

  const { data, isLoading } = useItemList({ type: typeFilter || undefined, search: search || undefined });

  const items = useMemo<MockItem[]>(() => {
    const source: MockItem[] = (data?.data ?? mockItems) as MockItem[];
    return source.filter((item) => {
      const matchType = !typeFilter || item.type === typeFilter;
      const matchActive =
        !activeFilter ||
        (activeFilter === 'active' ? item.isActive : !item.isActive);
      const matchSearch =
        !search || item.name.includes(search) || item.code.includes(search);
      return matchType && matchActive && matchSearch;
    });
  }, [data, typeFilter, activeFilter, search]);

  function startEdit(item: MockItem) {
    setEditingId(item.id);
    setEditForm({
      name: item.name,
      type: item.type,
      unit: item.unit,
      standardPrice: String(item.standardPrice),
      minStock: String(item.minStock),
      maxStock: String(item.maxStock),
      shelfLifeDays: String(item.shelfLifeDays),
    });
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">품목 마스터</h1>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setShowAddForm((v) => !v)}
        >
          품목 등록
        </Button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">신규 품목 등록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">품목코드</label>
                <Input placeholder="예: RM-005" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">품목명</label>
                <Input placeholder="품목명 입력" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">유형</label>
                <Select options={TYPE_OPTIONS.filter((o) => o.value)} value="" onChange={() => {}} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">단위</label>
                <Select options={UNIT_OPTIONS} value="" onChange={() => {}} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">기준단가 (원)</label>
                <Input type="number" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">최소재고</label>
                <Input type="number" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">최대재고</label>
                <Input type="number" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">유통기한 (일)</label>
                <Input type="number" placeholder="0" />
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
            placeholder="품목코드, 품목명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-36">
          <Select
            options={TYPE_OPTIONS}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ItemType | '')}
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
        <SkeletonTable rows={7} cols={9} />
      ) : items.length === 0 ? (
        <EmptyState
          title="품목이 없습니다"
          description="조건에 맞는 품목을 찾을 수 없습니다."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>품목코드</TableHead>
                <TableHead>품목명</TableHead>
                <TableHead>유형</TableHead>
                <TableHead>단위</TableHead>
                <TableHead className="text-right">기준단가</TableHead>
                <TableHead className="text-right">최소재고</TableHead>
                <TableHead className="text-right">최대재고</TableHead>
                <TableHead className="text-right">유통기한(일)</TableHead>
                <TableHead>활성여부</TableHead>
                <TableHead>액션</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) =>
                editingId === item.id ? (
                  <TableRow key={item.id} className="bg-blue-50">
                    <TableCell className="font-mono text-xs">{item.code}</TableCell>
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
                        onChange={(e) => setEditForm((f) => ({ ...f, type: e.target.value as ItemType }))}
                        className="h-8 w-28"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        options={UNIT_OPTIONS}
                        value={editForm.unit}
                        onChange={(e) => setEditForm((f) => ({ ...f, unit: e.target.value as ItemUnit }))}
                        className="h-8 w-20"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={editForm.standardPrice}
                        onChange={(e) => setEditForm((f) => ({ ...f, standardPrice: e.target.value }))}
                        className="h-8 w-24"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={editForm.minStock}
                        onChange={(e) => setEditForm((f) => ({ ...f, minStock: e.target.value }))}
                        className="h-8 w-20"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={editForm.maxStock}
                        onChange={(e) => setEditForm((f) => ({ ...f, maxStock: e.target.value }))}
                        className="h-8 w-20"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={editForm.shelfLifeDays}
                        onChange={(e) => setEditForm((f) => ({ ...f, shelfLifeDays: e.target.value }))}
                        className="h-8 w-20"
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
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs font-medium text-gray-900">{item.code}</TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell><ItemTypeBadge type={item.type} /></TableCell>
                    <TableCell className="text-sm">{item.unit}</TableCell>
                    <TableCell className="text-right text-sm">{item.standardPrice.toLocaleString()}원</TableCell>
                    <TableCell className="text-right text-sm">{item.minStock.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-sm">{item.maxStock.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-sm">{item.shelfLifeDays.toLocaleString()}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          item.isActive
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                      >
                        {item.isActive ? '활성' : '비활성'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Pencil className="h-3 w-3" />}
                        onClick={() => startEdit(item)}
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
