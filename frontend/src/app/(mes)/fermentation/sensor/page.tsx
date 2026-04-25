'use client';

import { useState, useEffect, useRef } from 'react';
import { Zap, Thermometer, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { useFermentationSensorData } from '@/features/fermentation/api';
import { Select } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

// ─── Mock Data ────────────────────────────────────────────────────────────────

const generateSensorData = () => {
  const now = new Date('2026-04-25T12:00:00Z');
  return Array.from({ length: 24 }, (_, i) => ({
    time: format(new Date(now.getTime() - (23 - i) * 3600000), 'HH:mm'),
    temperature: parseFloat(
      (3.5 + Math.sin(i * 0.3) * 1.2 + (Math.random() - 0.5) * 0.4).toFixed(2)
    ),
    ph: parseFloat((4.8 - i * 0.01 + (Math.random() - 0.5) * 0.05).toFixed(3)),
    salinity: parseFloat((2.1 + (Math.random() - 0.5) * 0.1).toFixed(3)),
  }));
};

const mockRooms = [
  {
    id: 'A',
    name: '발효실 A',
    temperature: 4.2,
    ph: 4.5,
    salinity: 2.1,
    tempOk: true,
    phOk: true,
    salinityOk: true,
  },
  {
    id: 'B',
    name: '발효실 B',
    temperature: 12.5,
    ph: 3.9,
    salinity: 2.3,
    tempOk: false,
    phOk: false,
    salinityOk: true,
  },
  {
    id: 'C',
    name: '발효실 C',
    temperature: 5.1,
    ph: 4.6,
    salinity: 4.2,
    tempOk: true,
    phOk: true,
    salinityOk: false,
  },
];

const mockAnomalies = [
  {
    id: '1',
    detectedAt: '2026-04-25T11:30:00Z',
    room: '발효실 A',
    sensorType: '온도',
    value: 12.5,
    threshold: 10,
    severity: 'HIGH',
    status: 'OPEN',
  },
  {
    id: '2',
    detectedAt: '2026-04-25T08:00:00Z',
    room: '발효실 B',
    sensorType: 'pH',
    value: 3.9,
    threshold: 4.2,
    severity: 'MEDIUM',
    status: 'ACKNOWLEDGED',
  },
  {
    id: '3',
    detectedAt: '2026-04-24T20:00:00Z',
    room: '발효실 C',
    sensorType: '염도',
    value: 4.2,
    threshold: 3.0,
    severity: 'HIGH',
    status: 'RESOLVED',
  },
];

const LOT_OPTIONS = [
  { value: 'FERM-20260425-001', label: 'FERM-20260425-001 (포기김치)' },
  { value: 'FERM-20260425-002', label: 'FERM-20260425-002 (깍두기)' },
  { value: 'FERM-20260424-002', label: 'FERM-20260424-002 (포기김치)' },
];

// ─── Severity / Status Helpers ────────────────────────────────────────────────

const SEVERITY_COLORS: Record<string, string> = {
  LOW: 'bg-gray-100 text-gray-600',
  MEDIUM: 'bg-yellow-100 text-yellow-700',
  HIGH: 'bg-orange-100 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-700',
};

const SEVERITY_LABELS: Record<string, string> = {
  LOW: '낮음',
  MEDIUM: '보통',
  HIGH: '높음',
  CRITICAL: '심각',
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: '미처리',
  ACKNOWLEDGED: '인지',
  RESOLVED: '해결',
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: 'bg-red-100 text-red-700',
  ACKNOWLEDGED: 'bg-yellow-100 text-yellow-700',
  RESOLVED: 'bg-green-100 text-green-700',
};

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function SensorTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-medium" style={{ color: entry.color }}>
            {entry.value.toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Room Card ────────────────────────────────────────────────────────────────

function RoomSensorCard({
  room,
}: {
  room: (typeof mockRooms)[number];
}) {
  const allOk = room.tempOk && room.phOk && room.salinityOk;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span
              className={twMerge(
                'w-2.5 h-2.5 rounded-full',
                allOk ? 'bg-green-500' : 'bg-red-500 animate-pulse'
              )}
            />
            {room.name}
          </span>
          <span
            className={twMerge(
              'text-xs font-medium px-2 py-0.5 rounded-full',
              allOk ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
            )}
          >
            {allOk ? '정상' : '이상감지'}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          {[
            {
              label: '온도',
              value: room.temperature,
              unit: '°C',
              ok: room.tempOk,
              range: '0~10°C',
            },
            {
              label: 'pH',
              value: room.ph,
              unit: '',
              ok: room.phOk,
              range: '4.2~4.8',
            },
            {
              label: '염도',
              value: room.salinity,
              unit: '%',
              ok: room.salinityOk,
              range: '1.5~3.0%',
            },
          ].map((metric) => (
            <div key={metric.label} className="flex flex-col items-center bg-gray-50 rounded-lg p-2">
              <span className="text-xs text-gray-500">{metric.label}</span>
              <span
                className={twMerge(
                  'text-base font-bold mt-0.5',
                  metric.ok ? 'text-gray-800' : 'text-red-600'
                )}
              >
                {metric.value.toFixed(1)}
                <span className="text-xs font-normal">{metric.unit}</span>
              </span>
              <span
                className={twMerge(
                  'text-xs',
                  metric.ok ? 'text-green-600' : 'text-red-500'
                )}
              >
                {metric.ok ? '정상' : '이상'}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Page Component ───────────────────────────────────────────────────────────

export default function FermentationSensorPage() {
  const [selectedLot, setSelectedLot] = useState('FERM-20260425-001');
  const [sensorData] = useState(generateSensorData);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Auto-refresh every 30 seconds
  const { refetch } = useFermentationSensorData(selectedLot);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      refetch();
      setLastRefresh(new Date());
    }, 30000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [refetch]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">발효실 센서 모니터링</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            마지막 갱신:{' '}
            {format(lastRefresh, 'HH:mm:ss', { locale: ko })}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-sm font-medium">
          <Zap className="h-3.5 w-3.5" />
          30초 자동갱신
        </span>
      </div>

      {/* Section 1: Room Status Cards */}
      <div>
        <h2 className="text-base font-semibold text-gray-700 mb-3">발효실 현황</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mockRooms.map((room) => (
            <RoomSensorCard key={room.id} room={room} />
          ))}
        </div>
      </div>

      {/* Section 2: Trend Chart */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>센서 추이 (최근 24시간)</CardTitle>
          <div className="w-56">
            <Select
              options={LOT_OPTIONS}
              value={selectedLot}
              onChange={(e) => setSelectedLot(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart
              data={sensorData}
              margin={{ top: 8, right: 16, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                axisLine={false}
                tickLine={false}
                interval={3}
              />
              <YAxis
                yAxisId="temp"
                orientation="left"
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                axisLine={false}
                tickLine={false}
                domain={[0, 15]}
              />
              <YAxis
                yAxisId="ph"
                orientation="right"
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                axisLine={false}
                tickLine={false}
                domain={[3.5, 7]}
              />
              <Tooltip content={<SensorTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />

              {/* Normal range reference lines */}
              <ReferenceLine
                yAxisId="temp"
                y={10}
                stroke="#EF4444"
                strokeDasharray="4 2"
                strokeWidth={1}
                label={{ value: '온도 상한(10°C)', position: 'insideTopLeft', fontSize: 10, fill: '#EF4444' }}
              />
              <ReferenceLine
                yAxisId="ph"
                y={4.8}
                stroke="#22C55E"
                strokeDasharray="4 2"
                strokeWidth={1}
                label={{ value: 'pH 상한(4.8)', position: 'insideTopRight', fontSize: 10, fill: '#22C55E' }}
              />
              <ReferenceLine
                yAxisId="ph"
                y={4.2}
                stroke="#22C55E"
                strokeDasharray="4 2"
                strokeWidth={1}
                label={{ value: 'pH 하한(4.2)', position: 'insideBottomRight', fontSize: 10, fill: '#22C55E' }}
              />

              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temperature"
                name="온도(°C)"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                yAxisId="ph"
                type="monotone"
                dataKey="ph"
                name="pH"
                stroke="#22C55E"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                yAxisId="ph"
                type="monotone"
                dataKey="salinity"
                name="염도(%)"
                stroke="#F97316"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-xs text-gray-400 mt-2 text-center">
            온도: 좌측 Y축 (0~15°C 표시) | pH·염도: 우측 Y축 (3.5~7 표시)
          </p>
        </CardContent>
      </Card>

      {/* Section 3: Anomaly Events Table */}
      <div>
        <h2 className="text-base font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          최근 이상 감지 이벤트
        </h2>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>발생시간</TableHead>
                <TableHead>발효실</TableHead>
                <TableHead>센서유형</TableHead>
                <TableHead>측정값</TableHead>
                <TableHead>임계값</TableHead>
                <TableHead>심각도</TableHead>
                <TableHead>상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockAnomalies.map((anomaly) => (
                <TableRow key={anomaly.id}>
                  <TableCell className="text-sm text-gray-600">
                    {format(new Date(anomaly.detectedAt), 'MM/dd HH:mm', { locale: ko })}
                  </TableCell>
                  <TableCell className="font-medium text-sm">{anomaly.room}</TableCell>
                  <TableCell className="text-sm">{anomaly.sensorType}</TableCell>
                  <TableCell className="font-semibold text-red-600 text-sm">
                    {anomaly.value}
                    {anomaly.sensorType === '온도' ? '°C' : anomaly.sensorType === '염도' ? '%' : ''}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {anomaly.threshold}
                    {anomaly.sensorType === '온도' ? '°C' : anomaly.sensorType === '염도' ? '%' : ''}
                  </TableCell>
                  <TableCell>
                    <span
                      className={twMerge(
                        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                        SEVERITY_COLORS[anomaly.severity] ?? 'bg-gray-100 text-gray-600'
                      )}
                    >
                      {SEVERITY_LABELS[anomaly.severity] ?? anomaly.severity}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={twMerge(
                        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                        STATUS_COLORS[anomaly.status] ?? 'bg-gray-100 text-gray-600'
                      )}
                    >
                      {STATUS_LABELS[anomaly.status] ?? anomaly.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
    </div>
  );
}
