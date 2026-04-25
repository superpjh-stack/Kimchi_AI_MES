'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { notify } from '@/stores/useNotificationStore';

interface UnitRow {
  id: string;
  code: string;
  name: string;
  symbol: string;
  isActive: boolean;
}

const initialUnits: UnitRow[] = [
  { id: '1', code: 'KG', name: '킬로그램', symbol: 'kg', isActive: true },
  { id: '2', code: 'G', name: '그램', symbol: 'g', isActive: true },
  { id: '3', code: 'L', name: '리터', symbol: 'L', isActive: true },
  { id: '4', code: 'ML', name: '밀리리터', symbol: 'mL', isActive: true },
  { id: '5', code: 'EA', name: '개', symbol: 'EA', isActive: true },
  { id: '6', code: 'BOX', name: '박스', symbol: 'BOX', isActive: true },
  { id: '7', code: 'PACK', name: '팩', symbol: 'PACK', isActive: true },
];

export default function MasterUnitsPage() {
  const [units, setUnits] = useState<UnitRow[]>(initialUnits);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUnit, setNewUnit] = useState({ code: '', name: '', symbol: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState({ code: '', name: '', symbol: '' });

  const handleAdd = () => {
    if (!newUnit.code || !newUnit.name || !newUnit.symbol) {
      notify.error('코드, 단위명, 기호를 모두 입력하세요.');
      return;
    }
    if (units.some((u) => u.code === newUnit.code.toUpperCase())) {
      notify.error('이미 존재하는 단위 코드입니다.');
      return;
    }
    setUnits((prev) => [
      ...prev,
      { id: String(Date.now()), code: newUnit.code.toUpperCase(), name: newUnit.name, symbol: newUnit.symbol, isActive: true },
    ]);
    setNewUnit({ code: '', name: '', symbol: '' });
    setShowAddForm(false);
    notify.success('단위가 등록되었습니다.', '단위 등록');
  };

  const startEdit = (unit: UnitRow) => {
    setEditingId(unit.id);
    setEditValues({ code: unit.code, name: unit.name, symbol: unit.symbol });
  };

  const saveEdit = (id: string) => {
    if (!editValues.code || !editValues.name || !editValues.symbol) {
      notify.error('코드, 단위명, 기호를 모두 입력하세요.');
      return;
    }
    setUnits((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, code: editValues.code.toUpperCase(), name: editValues.name, symbol: editValues.symbol } : u
      )
    );
    setEditingId(null);
    notify.success('단위가 수정되었습니다.', '단위 수정');
  };

  const cancelEdit = () => setEditingId(null);

  const handleDelete = (id: string, name: string) => {
    setUnits((prev) => prev.filter((u) => u.id !== id));
    notify.success(`"${name}" 단위가 삭제되었습니다.`);
  };

  const toggleActive = (id: string) => {
    setUnits((prev) =>
      prev.map((u) => (u.id === id ? { ...u, isActive: !u.isActive } : u))
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">단위 관리</h1>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowAddForm(!showAddForm)}>
          단위 등록
        </Button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">신규 단위 등록</h3>
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">코드</label>
              <Input
                placeholder="예: TON"
                className="w-28"
                value={newUnit.code}
                onChange={(e) => setNewUnit((p) => ({ ...p, code: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">단위명</label>
              <Input
                placeholder="예: 톤"
                className="w-36"
                value={newUnit.name}
                onChange={(e) => setNewUnit((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">기호</label>
              <Input
                placeholder="예: t"
                className="w-24"
                value={newUnit.symbol}
                onChange={(e) => setNewUnit((p) => ({ ...p, symbol: e.target.value }))}
              />
            </div>
            <Button onClick={handleAdd}>저장</Button>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>취소</Button>
          </div>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardContent className="pt-4">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>코드</TableHead>
                  <TableHead>단위명</TableHead>
                  <TableHead>기호</TableHead>
                  <TableHead>활성여부</TableHead>
                  <TableHead>수정 / 삭제</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {units.map((unit) => (
                  <TableRow key={unit.id}>
                    <TableCell>
                      {editingId === unit.id ? (
                        <Input
                          className="w-24 h-8 text-sm"
                          value={editValues.code}
                          onChange={(e) => setEditValues((p) => ({ ...p, code: e.target.value }))}
                        />
                      ) : (
                        <span className="font-mono text-xs font-semibold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                          {unit.code}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === unit.id ? (
                        <Input
                          className="w-36 h-8 text-sm"
                          value={editValues.name}
                          onChange={(e) => setEditValues((p) => ({ ...p, name: e.target.value }))}
                        />
                      ) : (
                        <span className="font-medium">{unit.name}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {editingId === unit.id ? (
                        <Input
                          className="w-24 h-8 text-sm"
                          value={editValues.symbol}
                          onChange={(e) => setEditValues((p) => ({ ...p, symbol: e.target.value }))}
                        />
                      ) : (
                        <span className="text-gray-600">{unit.symbol}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => toggleActive(unit.id)}
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          unit.isActive ? 'text-green-600' : 'text-gray-400'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${unit.isActive ? 'bg-green-500' : 'bg-gray-300'}`} />
                        {unit.isActive ? '활성' : '비활성'}
                      </button>
                    </TableCell>
                    <TableCell>
                      {editingId === unit.id ? (
                        <div className="flex items-center gap-1">
                          <Button size="sm" className="h-7 px-2" onClick={() => saveEdit(unit.id)}>
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 px-2" onClick={cancelEdit}>
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7"
                            leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                            onClick={() => startEdit(unit)}
                          >
                            수정
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                            onClick={() => handleDelete(unit.id, unit.name)}
                          >
                            삭제
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <div className="mt-4 text-xs text-gray-400">
            총 {units.length}개 단위 (활성: {units.filter((u) => u.isActive).length}개)
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
