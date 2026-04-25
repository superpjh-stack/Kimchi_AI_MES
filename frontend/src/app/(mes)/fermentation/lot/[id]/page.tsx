'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, FlaskConical, ThermometerIcon, Layers, Award } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useFermentationLotById } from '@/features/fermentation/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { FermentationPhase, FermentationStatus } from '@/types';

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_LOT = {
  id: '',
  lotNumber: 'KK-20260425-CABBAGE-001',
  itemId: '1',
  item: { id: '1', code: 'CABBAGE', name: 'Cabbage', nameKo: '배추', type: 'RAW_MATERIAL' as const, unit: 'KG' as const, standardPrice: 800, minStock: 500, maxStock: 5000, shelfLifeDays: 60, isActive: true, createdAt: '2026-01-01', updatedAt: '2026-01-01' },
  startDate: '2026-04-20T00:00:00Z',
  expectedEndDate: '2026-05-10T00:00:00Z',
  currentPhase: 'FERMENTING' as FermentationPhase,
  temperature: 4.2,
  phLevel: 4.5,
  salinityLevel: 2.1,
  batchSizeKg: 500,
  status: 'ACTIVE' as FermentationStatus,
  createdAt: '2026-04-20',
  updatedAt: '2026-04-25',
};

const PHASE_STEPS: { phase: FermentationPhase; label: string }[] = [
  { phase: 'SALTING', label: '절임' },
  { phase: 'MIXING', label: '양념 혼합' },
  { phase: 'FERMENTING', label: '발효' },
  { phase: 'COMPLETED', label: '완료' },
];

const MOCK_SENSOR_HISTORY = [
  { time: '04-20', temperature: 5.0, ph: 6.2, salinity: 2.0 },
  { time: '04-21', temperature: 4.8, ph: 5.8, salinity: 2.1 },
  { time: '04-22', temperature: 4.5, ph: 5.2, salinity: 2.1 },
  { time: '04-23', temperature: 4.3, ph: 4.8, salinity: 2.2 },
  { time: '04-24', temperature: 4.2, ph: 4.6, salinity: 2.1 },
  { time: '04-25', temperature: 4.2, ph: 4.5, salinity: 2.1 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function phaseIndex(phase: FermentationPhase): number {
  return PHASE_STEPS.findIndex((s) => s.phase === phase);
}

function statusBadgeVariant(status: FermentationStatus): 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'ACTIVE': return 'info';
    case 'COMPLETED': return 'success';
    case 'FAILED': return 'danger';
    case 'PAUSED': return 'warning';
  }
}

function statusLabel(status: FermentationStatus): string {
  switch (status) {
    case 'ACTIVE': return '진행중';
    case 'COMPLETED': return '완료';
    case 'FAILED': return '실패';
    case 'PAUSED': return '일시정지';
  }
}

function gradeFromSensors(ph: number, temp: number, salinity: number): 'A' | 'B' | 'C' {
  const phOk = ph >= 4.0 && ph <= 4.8;
  const tempOk = temp >= 2 && temp <= 8;
  const salOk = salinity >= 1.5 && salinity <= 3.0;
  const score = [phOk, tempOk, salOk].filter(Boolean).length;
  if (score === 3) return 'A';
  if (score === 2) return 'B';
  return 'C';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FermentationLotDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { data: apiData, isError } = useFermentationLotById(params.id);

  const lot = isError || !apiData ? { ...MOCK_LOT, id: params.id } : apiData;
  const currentPhaseIdx = phaseIndex(lot.currentPhase);
  const predictedGrade = gradeFromSensors(lot.phLevel ?? 4.5, lot.temperature ?? 4.2, lot.salinityLevel ?? 2.1);

  const gradeColor: Record<string, string> = {
    A: 'text-green-600',
    B: 'text-yellow-600',
    C: 'text-red-500',
  };
  const gradeBg: Record<string, string> = {
    A: 'bg-green-50 border-green-200',
    B: 'bg-yellow-50 border-yellow-200',
    C: 'bg-red-50 border-red-200',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/fermentation/lot')}
          className="flex items-center gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          목록으로
        </Button>
        <div className="flex items-center gap-2">
          <FlaskConical className="h-6 w-6 text-brand" />
          <h1 className="text-2xl font-bold text-gray-900">발효 LOT 상세</h1>
        </div>
      </div>

      {/* 1. LOT 기본정보 */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Layers className="h-4 w-4 text-brand" />
          LOT 기본정보
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-gray-500 mb-0.5">LOT번호</dt>
            <dd className="font-mono text-sm font-semibold text-gray-900">{lot.lotNumber}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 mb-0.5">품목</dt>
            <dd className="text-sm text-gray-900">{lot.item.nameKo}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 mb-0.5">배치 규모</dt>
            <dd className="text-sm font-medium text-gray-900">{lot.batchSizeKg.toLocaleString()} kg</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 mb-0.5">발효 시작일</dt>
            <dd className="text-sm text-gray-900">
              {format(new Date(lot.startDate), 'yyyy.MM.dd', { locale: ko })}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 mb-0.5">예상 완료일</dt>
            <dd className="text-sm text-gray-900">
              {format(new Date(lot.expectedEndDate), 'yyyy.MM.dd', { locale: ko })}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500 mb-0.5">상태</dt>
            <dd>
              <Badge variant={statusBadgeVariant(lot.status)} dot>
                {statusLabel(lot.status)}
              </Badge>
            </dd>
          </div>
        </div>
      </div>

      {/* 2. 발효 단계 진행 (Phase stepper) */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-brand" />
          발효 단계 진행
        </h2>
        <div className="flex items-center">
          {PHASE_STEPS.map((step, idx) => {
            const isDone = idx < currentPhaseIdx;
            const isCurrent = idx === currentPhaseIdx;
            const isPending = idx > currentPhaseIdx;
            return (
              <div key={step.phase} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center">
                  <div
                    className={[
                      'h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold border-2',
                      isDone ? 'bg-brand border-brand text-white' : '',
                      isCurrent ? 'bg-brand-50 border-brand text-brand ring-4 ring-brand/20' : '',
                      isPending ? 'bg-gray-100 border-gray-200 text-gray-400' : '',
                    ].join(' ')}
                  >
                    {isDone ? '✓' : idx + 1}
                  </div>
                  <span className={`mt-1.5 text-xs font-medium ${isCurrent ? 'text-brand' : isPending ? 'text-gray-400' : 'text-gray-600'}`}>
                    {step.label}
                  </span>
                </div>
                {idx < PHASE_STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 mb-5 ${idx < currentPhaseIdx ? 'bg-brand' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 센서 이력 */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <ThermometerIcon className="h-4 w-4 text-brand" />
          센서 이력
        </h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={MOCK_SENSOR_HISTORY} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="time" tick={{ fontSize: 12 }} />
            <YAxis yAxisId="temp" orientation="left" tick={{ fontSize: 12 }} label={{ value: '°C / %', angle: -90, position: 'insideLeft', fontSize: 11, offset: 10 }} />
            <YAxis yAxisId="ph" orientation="right" domain={[3.5, 7]} tick={{ fontSize: 12 }} label={{ value: 'pH', angle: 90, position: 'insideRight', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
              formatter={(value: number, name: string) => {
                const labels: Record<string, string> = { temperature: '온도(°C)', ph: 'pH', salinity: '염도(%)' };
                return [value.toFixed(2), labels[name] ?? name];
              }}
            />
            <Legend formatter={(v: string) => {
              const labels: Record<string, string> = { temperature: '온도(°C)', ph: 'pH', salinity: '염도(%)' };
              return labels[v] ?? v;
            }} />
            <Line yAxisId="temp" type="monotone" dataKey="temperature" stroke="#f97316" strokeWidth={2} dot={false} name="temperature" />
            <Line yAxisId="ph" type="monotone" dataKey="ph" stroke="#3b82f6" strokeWidth={2} dot={false} name="ph" />
            <Line yAxisId="temp" type="monotone" dataKey="salinity" stroke="#10b981" strokeWidth={2} dot={false} name="salinity" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 4. 품질예측 결과 */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Award className="h-4 w-4 text-brand" />
          품질예측 결과 (AI)
        </h2>
        <div className={`rounded-xl border-2 p-5 ${gradeBg[predictedGrade]}`}>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-xs font-medium text-gray-500 mb-1">예측 등급</p>
              <p className={`text-5xl font-black ${gradeColor[predictedGrade]}`}>{predictedGrade}</p>
            </div>
            <div className="flex-1 space-y-2">
              {[
                { label: 'pH', value: lot.phLevel ?? 4.5, min: 4.0, max: 4.8, unit: '' },
                { label: '발효 온도', value: lot.temperature ?? 4.2, min: 2, max: 8, unit: '°C' },
                { label: '염도', value: lot.salinityLevel ?? 2.1, min: 1.5, max: 3.0, unit: '%' },
              ].map(({ label, value, min, max, unit }) => {
                const ok = value >= min && value <= max;
                return (
                  <div key={label} className="flex items-center gap-2 text-sm">
                    <span className={ok ? 'text-green-600 font-bold' : 'text-red-500 font-bold'}>
                      {ok ? '✓' : '✗'}
                    </span>
                    <span className="text-gray-700 w-20">{label}</span>
                    <span className="font-semibold text-gray-900">{value}{unit}</span>
                    <span className="text-gray-400 text-xs">(기준: {min}~{max}{unit})</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
