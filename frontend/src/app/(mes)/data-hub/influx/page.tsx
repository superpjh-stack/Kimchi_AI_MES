'use client';

import { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';

type Measurement = '발효실온도' | '발효pH' | '발효염도' | '설비압력';
type TimeRange = '최근1시간' | '최근6시간' | '최근24시간' | '최근7일';
type Aggregation = 'RAW' | '1분평균' | '5분평균' | '1시간평균';

interface TimeSeriesPoint {
  time: string;
  value: number;
  isAnomaly: boolean;
}

const MEASUREMENT_CONFIG: Record<
  Measurement,
  { label: string; unit: string; base: number; variance: number; min: number; max: number; color: string }
> = {
  발효실온도: { label: '발효실 온도', unit: '°C', base: 4.5, variance: 2, min: 2, max: 8, color: '#E8563A' },
  발효pH: { label: '발효 pH', unit: 'pH', base: 4.5, variance: 0.5, min: 4.2, max: 4.8, color: '#3B82F6' },
  발효염도: { label: '발효 염도', unit: '%', base: 2.2, variance: 0.6, min: 1.5, max: 3.0, color: '#8B5CF6' },
  설비압력: { label: '설비 압력', unit: 'kPa', base: 101.3, variance: 5, min: 98, max: 105, color: '#F59E0B' },
};

const MEASUREMENT_OPTIONS = Object.keys(MEASUREMENT_CONFIG).map((k) => ({ value: k, label: k }));
const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '최근1시간', label: '최근 1시간' },
  { value: '최근6시간', label: '최근 6시간' },
  { value: '최근24시간', label: '최근 24시간' },
  { value: '최근7일', label: '최근 7일' },
];
const AGGREGATION_OPTIONS: { value: Aggregation; label: string }[] = [
  { value: 'RAW', label: 'RAW' },
  { value: '1분평균', label: '1분 평균' },
  { value: '5분평균', label: '5분 평균' },
  { value: '1시간평균', label: '1시간 평균' },
];

function generateTimeSeries(baseValue: number, variance: number): TimeSeriesPoint[] {
  return Array.from({ length: 24 }, (_, i) => ({
    time: format(
      new Date(new Date('2026-04-25T00:00:00Z').getTime() + i * 3600000),
      'HH:mm',
      { locale: ko }
    ),
    value: parseFloat((baseValue + (Math.sin(i * 0.5) * variance * 0.5 + (Math.random() - 0.5) * variance * 0.5)).toFixed(2)),
    isAnomaly: Math.random() < 0.05,
  }));
}

export default function DataHubInfluxPage() {
  const [measurement, setMeasurement] = useState<Measurement>('발효pH');
  const [timeRange, setTimeRange] = useState<TimeRange>('최근24시간');
  const [aggregation, setAggregation] = useState<Aggregation>('1시간평균');
  const [page, setPage] = useState(1);

  const config = MEASUREMENT_CONFIG[measurement];

  const data = useMemo(() => {
    const cfg = MEASUREMENT_CONFIG[measurement];
    return generateTimeSeries(cfg.base, cfg.variance);
  }, [measurement]);

  const anomalyCount = data.filter((d) => d.isAnomaly).length;
  const values = data.map((d) => d.value);
  const minVal = Math.min(...values).toFixed(2);
  const maxVal = Math.max(...values).toFixed(2);
  const avgVal = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(data.length / ITEMS_PER_PAGE);
  const pagedData = data.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">시계열 데이터</h1>
        <p className="text-sm text-gray-500 mt-0.5">IoT 센서 시계열 데이터 조회 및 분석</p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-40">
          <label className="block text-xs font-medium text-gray-600 mb-1">측정값</label>
          <Select
            options={MEASUREMENT_OPTIONS}
            value={measurement}
            onChange={(e) => setMeasurement(e.target.value as Measurement)}
          />
        </div>
        <div className="w-36">
          <label className="block text-xs font-medium text-gray-600 mb-1">기간</label>
          <Select
            options={TIME_RANGE_OPTIONS}
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
          />
        </div>
        <div className="w-36">
          <label className="block text-xs font-medium text-gray-600 mb-1">집계</label>
          <Select
            options={AGGREGATION_OPTIONS}
            value={aggregation}
            onChange={(e) => setAggregation(e.target.value as Aggregation)}
          />
        </div>
        <Button className="self-end">조회</Button>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle>
            {config.label} ({config.unit}) — {timeRange} / {aggregation}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data}>
              <defs>
                <linearGradient id="influxGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={config.color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={config.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="time" tick={{ fontSize: 11 }} interval={3} />
              <YAxis
                tick={{ fontSize: 12 }}
                domain={[
                  parseFloat((config.min - config.variance * 0.5).toFixed(1)),
                  parseFloat((config.max + config.variance * 0.5).toFixed(1)),
                ]}
                unit={` ${config.unit}`}
              />
              <Tooltip formatter={(v: number) => [`${v} ${config.unit}`, config.label]} />
              <ReferenceLine y={config.min} stroke="#3B82F6" strokeDasharray="4 4" label={{ value: `하한 ${config.min}`, fontSize: 10, fill: '#3B82F6' }} />
              <ReferenceLine y={config.max} stroke="#E8563A" strokeDasharray="4 4" label={{ value: `상한 ${config.max}`, fontSize: 10, fill: '#E8563A' }} />
              <Area
                type="monotone"
                dataKey="value"
                name={config.label}
                stroke={config.color}
                strokeWidth={2}
                fill="url(#influxGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: '최소값', value: `${minVal} ${config.unit}` },
          { label: '최대값', value: `${maxVal} ${config.unit}` },
          { label: '평균값', value: `${avgVal} ${config.unit}` },
          { label: '이상감지 건수', value: `${anomalyCount}건`, highlight: anomalyCount > 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`bg-white rounded-xl border p-4 shadow-sm ${
              stat.highlight ? 'border-amber-300' : 'border-gray-200'
            }`}
          >
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-xl font-bold ${stat.highlight ? 'text-amber-600' : 'text-gray-900'}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Data table */}
      <Card>
        <CardHeader>
          <CardTitle>측정 데이터 (최근 {data.length}건)</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>시간</TableHead>
                  <TableHead>측정값</TableHead>
                  <TableHead>단위</TableHead>
                  <TableHead>이상여부</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedData.map((row, i) => (
                  <TableRow key={i} className={row.isAnomaly ? 'bg-red-50' : ''}>
                    <TableCell className="font-mono text-sm">{row.time}</TableCell>
                    <TableCell className={`font-semibold ${row.isAnomaly ? 'text-red-600' : ''}`}>
                      {row.value}
                    </TableCell>
                    <TableCell>{config.unit}</TableCell>
                    <TableCell>
                      {row.isAnomaly ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="h-3 w-3" />
                          이상감지
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">정상</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={data.length}
              limit={ITEMS_PER_PAGE}
              onPageChange={setPage}
              onLimitChange={() => {}}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
