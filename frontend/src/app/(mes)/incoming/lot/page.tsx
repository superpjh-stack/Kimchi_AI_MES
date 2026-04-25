'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

// TODO: replace with useLotList() when API ready

type LotStatus = '재고중' | '사용중' | '완료' | '폐기';

interface MockLot {
  id: string;
  lotNumber: string;
  itemName: string;
  supplierName: string;
  receivedDate: string;
  quantityKg: number;
  availableKg: number;
  expiryDate: string;
  status: LotStatus;
}

const mockLots: MockLot[] = [
  { id: '1', lotNumber: 'KK-20260424-CABBAGE-001', itemName: '배추', supplierName: '강원신선농산', receivedDate: '2026-04-24', quantityKg: 1000, availableKg: 750, expiryDate: '2026-06-24', status: '재고중' },
  { id: '2', lotNumber: 'KK-20260424-GARLIC-001', itemName: '마늘', supplierName: '의성마늘농협', receivedDate: '2026-04-24', quantityKg: 200, availableKg: 0, expiryDate: '2026-10-24', status: '완료' },
  { id: '3', lotNumber: 'KK-20260423-CHILI-001', itemName: '고춧가루', supplierName: '영양고추유통', receivedDate: '2026-04-23', quantityKg: 500, availableKg: 300, expiryDate: '2027-04-23', status: '사용중' },
  { id: '4', lotNumber: 'KK-20260422-GINGER-001', itemName: '생강', supplierName: '서천생강영농', receivedDate: '2026-04-22', quantityKg: 100, availableKg: 80, expiryDate: '2026-08-22', status: '재고중' },
  { id: '5', lotNumber: 'KK-20260420-SALT-001', itemName: '천일염', supplierName: '신안소금협동조합', receivedDate: '2026-04-20', quantityKg: 2000, availableKg: 1500, expiryDate: '2028-04-20', status: '재고중' },
  { id: '6', lotNumber: 'KK-20260415-CABBAGE-001', itemName: '배추', supplierName: '강원신선농산', receivedDate: '2026-04-15', quantityKg: 800, availableKg: 0, expiryDate: '2026-06-15', status: '완료' },
];

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: '재고중', label: '재고중' },
  { value: '사용중', label: '사용중' },
  { value: '완료', label: '완료' },
  { value: '폐기', label: '폐기' },
];

function LotStatusBadge({ status }: { status: LotStatus }) {
  const map: Record<LotStatus, { label: string; variant: 'info' | 'brand' | 'success' | 'danger' }> = {
    '재고중': { label: '재고중', variant: 'info' },
    '사용중': { label: '사용중', variant: 'brand' },
    '완료': { label: '완료', variant: 'success' },
    '폐기': { label: '폐기', variant: 'danger' },
  };
  const config = map[status];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

export default function IncomingLotPage() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [selectedLot, setSelectedLot] = useState<MockLot | null>(null);

  const filtered = mockLots.filter((lot) => {
    if (statusFilter && lot.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!lot.lotNumber.toLowerCase().includes(q) && !lot.itemName.toLowerCase().includes(q)) return false;
    }
    if (startDate && lot.receivedDate < startDate) return false;
    if (endDate && lot.receivedDate > endDate) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">LOT 관리</h1>
      </div>

      {/* LOT Detail Drawer */}
      {selectedLot && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/20"
            onClick={() => setSelectedLot(null)}
          />
          <aside className="fixed inset-y-0 right-0 z-50 w-96 bg-white shadow-xl border-l border-gray-200 flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">LOT 상세 정보</h2>
              <button
                onClick={() => setSelectedLot(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                aria-label="닫기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">LOT번호</dt>
                  <dd className="font-mono text-sm font-semibold text-gray-900">{selectedLot.lotNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">품목</dt>
                  <dd className="text-sm text-gray-900">{selectedLot.itemName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">공급처</dt>
                  <dd className="text-sm text-gray-900">{selectedLot.supplierName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">수량 / 가용수량</dt>
                  <dd className="text-sm text-gray-900">
                    {selectedLot.quantityKg.toLocaleString()} kg / {selectedLot.availableKg.toLocaleString()} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">유효기간</dt>
                  <dd className="text-sm text-gray-900">
                    {format(new Date(selectedLot.expiryDate), 'yyyy.MM.dd', { locale: ko })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">입고일</dt>
                  <dd className="text-sm text-gray-900">
                    {format(new Date(selectedLot.receivedDate), 'yyyy.MM.dd', { locale: ko })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500 mb-0.5">검사결과</dt>
                  <dd className="text-sm">
                    <LotStatusBadge status={selectedLot.status} />
                  </dd>
                </div>
              </dl>
            </div>
            <div className="px-5 py-4 border-t border-gray-100">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  router.push(`/incoming/${selectedLot.id}`);
                  setSelectedLot(null);
                }}
              >
                LOT 추적 보기
              </Button>
            </div>
          </aside>
        </>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-44">
          <Select
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Input
            type="date"
            className="w-40"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="flex items-center text-gray-400 text-sm">~</span>
          <Input
            type="date"
            className="w-40"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="w-64">
          <Input
            placeholder="LOT번호, 품목명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Table */}
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>LOT번호</TableHead>
              <TableHead>품목명</TableHead>
              <TableHead>공급처</TableHead>
              <TableHead>입고일</TableHead>
              <TableHead>수량(kg)</TableHead>
              <TableHead>가용수량(kg)</TableHead>
              <TableHead>유효기간</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>추적</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-gray-400">
                  조건에 맞는 LOT 정보가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((lot) => (
                <TableRow key={lot.id} className="cursor-pointer hover:bg-brand-50/40" onClick={() => setSelectedLot(lot)}>
                  <TableCell className="font-mono text-xs font-medium text-gray-900">
                    {lot.lotNumber}
                  </TableCell>
                  <TableCell className="font-medium">{lot.itemName}</TableCell>
                  <TableCell className="text-gray-600">{lot.supplierName}</TableCell>
                  <TableCell>
                    {format(new Date(lot.receivedDate), 'yyyy.MM.dd', { locale: ko })}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {lot.quantityKg.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {lot.availableKg.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {format(new Date(lot.expiryDate), 'yyyy.MM.dd', { locale: ko })}
                  </TableCell>
                  <TableCell>
                    <LotStatusBadge status={lot.status} />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/incoming/${lot.id}`);
                      }}
                    >
                      LOT 추적
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
